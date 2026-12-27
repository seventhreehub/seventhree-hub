"""Produce an offline review copy from a committed tree. Never walk the working directory."""
import argparse
import hashlib
import io
import re
import subprocess
import tarfile
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

LIMIT = 35000
BLOCK = re.compile(rb'-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY|sb_(?:secret|publishable)_[\w-]{16,}|'
                   rb'eyJ[\w-]{15,}\.[\w-]+\.[\w-]+|(?:postgres(?:ql)?|https?)://[^/\s:]+:[^/\s]+@|'
                   rb'gh[pousr]_[a-zA-Z0-9]{28,}|github_pat_[a-zA-Z0-9_]{30,}|AKIA[A-Z0-9]{16}')
DENY = {'.pem', '.keystore', '.key', '.p12', '.jks', '.p8', '.mobileprovision', '.dump', '.db'}
EXCLUDE = {'google-services.json', 'GoogleService-Info.plist', 'credentials.json', 'phase3-test-settings.local.json'}


def git(*args):
    return subprocess.check_output(['git', *args])


def sections(data):
    data.decode('utf-8', 'strict')
    start, block = 1, bytearray()
    for index, line in enumerate(data.splitlines(keepends=True), 1):
        if len(line) > LIMIT:
            raise ValueError('Oversize source line')
        if len(block) + len(line) > LIMIT:
            yield start, index - 1, bytes(block)
            block.clear()
            start = index
        block.extend(line)
    if block:
        yield start, index, bytes(block)


def export(ref, destination):
    commit = git('rev-parse', '--verify', ref + '^{commit}').decode().strip()
    files = {}
    excluded = []
    tree = git('archive', '--format=tar', commit)
    with tarfile.open(fileobj=io.BytesIO(tree)) as archive:
        for entry in archive:
            path = Path(entry.name)
            if entry.isdir():
                continue
            if (not entry.isfile() or path.name.startswith('.env') or
                    path.suffix in DENY or path.name in EXCLUDE):
                excluded.append(entry.name)
                continue
            data = archive.extractfile(entry).read()
            # Three deliberately invalid URL parser fixtures, not sign-in information.
            samples = {
                'supabase/audits/round-three.sql': b'http://' b'name:pass@a.org',
                'tests/donation-link.test.mjs': b'https://' b'user:password@example.test',
                'tests/round-three.test.mjs': b'https://' b'name:password@safe.org',
            }
            if BLOCK.search(data.replace(samples[entry.name], b'') if entry.name in samples else data):
                raise ValueError('Inspect credential-like material in ' + entry.name)
            files[entry.name] = data
    notes = ['SevenThree Hub 1.0.0 | independent source review', 'Commit ' + commit,
             'Exclusions ' + ', '.join(excluded),
             'The committed snapshot has no Git history, local settings, runtime secrets or build artefacts.',
             'Review copies use inclusive line ranges. Join each file in lexical order without separators.',
             'Do not run migrations or publish this review copy.', '']
    parts = {}
    for name, data in files.items():
        root = '/' not in name
        if root and Path(name).suffix in {'.js', '.mjs', '.cjs', '.ts', '.json', '.cmd'}:
            group = 'App' if name == 'App.js' else 'Root'
            for first, last, block in sections(data):
                part = f'{group}/{name}.L{first:05d}-L{last:05d}.txt'
                parts[part] = block
            assert b''.join(v for k, v in sorted(parts.items()) if k.startswith(f'{group}/{name}.L')) == data
    assert all(len(data) <= LIMIT and data.decode('utf8') for data in parts.values())
    for suffix, bundle in [('Source', files), ('Root-review', parts)]:
        path = destination / f'SevenThree-{commit[:8]}-{suffix}.zip'
        manifest = notes + [f'{hashlib.sha256(v).hexdigest()}  {len(v)}  {k}' for k, v in sorted(bundle.items())]
        with ZipFile(path, 'x', compression=ZIP_DEFLATED) as output:
            output.writestr('MANIFEST.txt', '\n'.join(manifest) + '\n')
            for key, value in bundle.items():
                output.writestr(key, value)
        with ZipFile(path) as output:
            assert output.testzip() is None
            assert all(output.read(k) == v for k, v in bundle.items())
        print(path.name, len(bundle), 'files', hashlib.sha256(path.read_bytes()).hexdigest())
    print('App.js', sum(k.startswith('App/') for k in parts), 'chunks. Max bytes', max(map(len, parts.values())))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('commit')
    parser.add_argument('directory', type=Path)
    args = parser.parse_args()
    export(args.commit, args.directory)
