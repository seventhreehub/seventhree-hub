const BUCKETS = ['discussion-photos', 'club-discussion-photos', 'reviewed-photos'];
export const LIST_LIMIT = 100;
const MAX_BATCHES = 20;
type FileEntry = { id: string | null; name: string };

type Cleanup = {
  list: (bucket: string) => Promise<FileEntry[]>;
  remove: (bucket: string, paths: string[]) => Promise<void>;
  protectedFixture: () => Promise<boolean>;
  freezeMedia?: () => Promise<void>;
  scrub: () => Promise<void>;
  deleteLogin: () => Promise<void>;
};

export function referencesUserAttachment(value: string, uid: string): boolean {
  let path = value.split(/[?#]/, 1)[0];
  try {
    path = decodeURIComponent(path);
  } catch {
    // A malformed escape must not hide an otherwise recognisable fixture path.
  }
  return BUCKETS.some((bucket) => ('/' + path).includes('/' + bucket + '/' + uid + '/'));
}

// Supabase's recursive listing is not implicit. Fail closed on any folder or
// unexpected name rather than silently leaving its contents behind.
function filePaths(files: FileEntry[], uid: string): string[] {
  return files.map(({ id, name }) => {
    if (!id || !name || name === '.' || name === '..' || /[/\\]/.test(name)) {
      throw new Error('Unexpected account photo path.');
    }
    return `${uid}/${name}`;
  });
}

export async function completeDeletion(uid: string, io: Cleanup): Promise<'deleted' | 'protected-fixture'> {
  if (await io.protectedFixture()) return 'protected-fixture';
  await io.freezeMedia?.();

  for (const bucket of BUCKETS) {
    let previous = new Set<string>();
    for (let batch = 0;; batch++) {
      const paths = filePaths(await io.list(bucket), uid);
      if (!paths.length) break;
      if (batch >= MAX_BATCHES || paths.some((path) => previous.has(path))) {
        throw new Error('Account photo cleanup did not finish.');
      }
      if (await io.protectedFixture()) return 'protected-fixture';
      await io.remove(bucket, paths);
      previous = new Set(paths);
    }
  }

  // Don't scrub database data or remove the login until all buckets verify
  // empty. A partially completed Storage deletion can safely be retried.
  for (const bucket of BUCKETS) {
    if ((await io.list(bucket)).length) throw new Error('Account photos remain.');
  }
  if (await io.protectedFixture()) return 'protected-fixture';
  await io.scrub();
  await io.deleteLogin();
  return 'deleted';
}
