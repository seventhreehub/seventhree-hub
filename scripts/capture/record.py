"""Record the isolated Club Directory journey on an Android emulator."""
import json
import re
import shutil
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

APP = "com.seventhreehub.app"
TREE = "/sdcard/seventhree-capture.xml"
EVIDENCE = Path("evidence")
# Screen markers disambiguate navigation labels from the account header.
STEPS = (
    ("directory", "Club Directory", r"Australia", 3.5),
    ("country", "Back to Countries", r"Le Fevre", 4),
    ("club", "Back to Australia", r"Announcements(?:\s*·\s*\d+ pending)?", 5),
    ("announcement", "2026 Le Fevre Veterans", r"Club Hub", 7),
)


def adb(*args, timeout=15):
    return subprocess.check_output(
        ["adb", *map(str, args)], timeout=timeout, stderr=subprocess.DEVNULL
    )


def shell(*args, timeout=15):
    return adb("shell", *args, timeout=timeout)


def labels(node):
    return [re.sub(r"^[←↩]\s*|\s*→$", "", " ".join(s.split()))
            for s in (node.get("text", ""), node.get("content-desc", "")) if s]


def targets(tree, pattern):
    matches = set()
    for node in tree.iter("node"):
        if node.get("package") != APP or node.get("enabled") != "true":
            continue
        if not any(re.fullmatch(pattern, label) for label in labels(node)):
            continue
        bounds = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.get("bounds", ""))
        if bounds:
            left, top, right, bottom = map(int, bounds.groups())
            if right > left and bottom > top:
                matches.add(((left + right) // 2, (top + bottom) // 2))
    return matches


def wait_for_screen(step, marker, selector, timeout=16):
    deadline = time.monotonic() + timeout
    diagnostic = {"step": step, "attempts": 0, "marker": False, "matches": 0}
    while (remaining := deadline - time.monotonic()) > 0:
        diagnostic["attempts"] += 1
        try:
            result = shell("uiautomator", "dump", TREE, timeout=min(5, remaining))
            if b"dumped to:" not in result:
                raise ValueError("No fresh hierarchy")
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                break
            tree = ET.fromstring(adb("exec-out", "cat", TREE, timeout=min(3, remaining)))
            diagnostic["marker"] = bool(targets(tree, re.escape(marker)))
            matches = targets(tree, selector)
            if selector == "Le Fevre":
                # The header repeats the active club name above the directory rows.
                back = targets(tree, "Back to Countries")
                matches = {point for point in matches if back and point[1] > min(y for _, y in back)}
            diagnostic["matches"] = len(matches)
            if diagnostic["marker"] and len(matches) == 1:
                return matches.pop()
        except (subprocess.SubprocessError, ET.ParseError, ValueError) as error:
            diagnostic["last_error_type"] = type(error).__name__
        time.sleep(max(0, min(0.25, deadline - time.monotonic())))
    EVIDENCE.mkdir(exist_ok=True)
    (EVIDENCE / "screen-readiness.json").write_text(json.dumps(diagnostic, indent=2))
    raise RuntimeError(f"Screen readiness failed at {step}")


def tap(point):
    shell("input", "tap", *point)


def take(recording=False):
    for step, marker, selector, hold in STEPS:
        start = time.monotonic()
        point = wait_for_screen(step, marker, selector, timeout=8 if recording else 16)
        if recording:  # Deliberate dwell for the viewer after verifying readiness.
            time.sleep(max(0, hold - (time.monotonic() - start)))
        tap(point)
    wait_for_screen("return", "Back to Australia", STEPS[2][2], timeout=8)
    if recording:
        time.sleep(4)


def reset():
    tap(wait_for_screen("return-to-country", "Back to Australia", "Back to Australia"))
    tap(wait_for_screen("return-to-directory", "Back to Countries", "Back to Countries"))
    wait_for_screen(*STEPS[0][:3])


def run():
    EVIDENCE.mkdir(exist_ok=True)
    shell("am", "force-stop", APP)
    shell("am", "start", "-n", f"{APP}/.MainActivity")
    menu = "Open all sections"
    tap(wait_for_screen("launch", menu, menu))
    tap(wait_for_screen("menu", "Club Directory", "Club Directory"))
    take()
    reset()
    for index in range(2):
        destination = f"/sdcard/take{index}.mp4"
        recorder = subprocess.Popen(["adb", "shell", "screenrecord", "--size", "1080x1920",
                                     "--bit-rate", "12000000", "--time-limit", "35", destination])
        try:
            take(recording=True)
        finally:
            # Android flushes the MP4 at its time limit.
            recorder.wait(timeout=40)
        try:
            adb("pull", destination, EVIDENCE)
        except subprocess.SubprocessError:
            print(f"Android encoder did not return take {index}; trying the emulator recorder.")
            reset()
            break
        reset()
    # Independent recording path for system images without a working AVC encoder.
    path = Path("/tmp/native.webm")
    adb("emu", "screenrecord", "start", "--time-limit", "40", path)
    try:
        take(recording=True)
    finally:
        adb("emu", "screenrecord", "stop")
    if path.exists():
        shutil.copyfile(path, EVIDENCE / "native.webm")


if __name__ == "__main__":
    run()
