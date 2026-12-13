"""Isolated Android acceptance. Only case names and outcomes may enter public logs."""
import base64
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
import re
import xml.etree.ElementTree as ET

APP = "com.seventhreehub.app"
ROLES = ("member","secretary","regional","australia","scorekeeper","global")
tmp = Path(os.environ["RUNNER_TEMP"])
secret = os.environ.pop("ANDROID_PHASE3_QA", "")
accounts = json.loads(base64.b64decode(secret))["users"] if secret else {}
failures = []
evidence = Path("evidence")
evidence.mkdir(exist_ok=True)

def tap(text):
    return {"tapOn": text}
def see(text):
    return {"extendedWaitUntil":{"visible": text,"timeout": 35000}}
def scroll(text,direction="DOWN"):
    return {"scrollUntilVisible":{"element":text,"direction":direction,"timeout":20000,"visibilityPercentage":50}}
def menu(name):
    return [tap("More"),scroll(name),tap(name),"waitForAnimationToEnd"]
def shot(name):
    return {"captureAfter":name}
def launch():
    return [{"launchApp":{"clearState": True}}]
def login(role):
    user=accounts[role]
    return launch()+[see("rider@example.co.uk"),tap("rider@example.co.uk"),
        {"inputText":user["email"]},"hideKeyboard",tap("••••••••"),
        {"inputText":user["password"]},"hideKeyboard",
        {"tapOn":{"text":"Sign In","index":1}},see("Matches"),see(".*Isolated Phase 3.*Remote push off.*"),
        see("Welcome back.*"),"waitForAnimationToEnd"]
def probe_player(provider):
    # Optional visual evidence only. Never guess coordinates or act on consent prompts.
    try:
        subprocess.run(["adb","shell","uiautomator","dump","/sdcard/player.xml"],
            check=True,capture_output=True,timeout=12)
        tree=ET.fromstring(subprocess.check_output(["adb","exec-out","cat","/sdcard/player.xml"],timeout=8))
        targets=[]
        for node in tree.iter("node"):
            if node.get("package")!=APP or node.get("enabled")!="true":
                continue
            if any(node.get(key,"").strip().lower() in ("play","play video","play video (k)","play (k)")
                   for key in ("text","content-desc")):
                x,y,r,b=map(int,re.findall(r"-?\d+",node.get("bounds","")))
                if 0<=x<r<=1080 and 300<y<b<1930:
                    targets.append(((x+r)//2,(y+b)//2))
        if len(targets)!=1:
            print(provider,"no unique visible Play control")
            return
        subprocess.run(["adb","shell","input","tap",*map(str,targets[0])],check=True,timeout=8)
        for i in (1,2):
            time.sleep(7)
            frame=subprocess.check_output(["adb","exec-out","screencap","-p"],timeout=15)
            (evidence/f"{provider}-probe-{i}.png").write_bytes(frame)
    except (subprocess.SubprocessError,ValueError,ET.ParseError):
        print(provider,"playback probe unavailable")

def case(name,steps):
    with tempfile.TemporaryDirectory(dir=tmp) as work:
        capture = steps[-1].get("captureAfter") if isinstance(steps[-1],dict) else None
        if capture:
            steps = steps[:-1]
        path=Path(work)/"flow.yaml"
        path.write_text("appId: "+APP+"\n---\n"+json.dumps(steps,ensure_ascii=False))
        try:
            command=[str(tmp/"maestro/bin/maestro"),"test","--test-output-dir",work,str(path)]
            run=subprocess.run(command,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=210,cwd=work)
            if name=="registration" and run.returncode and b"COMPLETED" not in run.stdout:
                print("First cold launch completed zero steps. Retrying once.",flush=True)
                time.sleep(5)
                run=subprocess.run(command,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=210,cwd=work)
            ok=run.returncode==0
            if not ok:
                # Report only the step number, never login parameters, logs or UI trees.
                print(name,"completed commands",run.stdout.count(b"COMPLETED"))
        except subprocess.TimeoutExpired:
            ok=False
        if ok and capture:
            if capture in ("youtube","instagram"):
                time.sleep(8)  # Allow provider responses to appear in the private evidence.
            frame=subprocess.check_output(["adb","exec-out","screencap","-p"],timeout=15)
            ok=frame.startswith(b"\x89PNG\r\n\x1a\n")
            if ok:
                (evidence/(capture+".png")).write_bytes(frame)
                if capture in ("youtube","instagram"):
                    probe_player(capture)
        if not ok:
            failures.append(name)
            if not name.endswith(("-login","-logout")) and name not in ("recovery","registration"):
                with (evidence/(name+"-failure.png")).open("wb") as out:
                    subprocess.run(["adb","exec-out","screencap","-p"],stdout=out,timeout=10)
        print(name, "PASS" if ok else "FAIL",flush=True)
        return ok

guest=launch()+[scroll(".*Isolated Phase 3.*Remote push off.*"),scroll("Continue as Guest.*"),
    tap("Continue as Guest.*"),see("Matches"),"waitForAnimationToEnd"]
case("registration",launch()+[see("Create Account"),tap("Create Account"),see("Full Name"),
    scroll("Read Terms"),tap("Read Terms"),see("Terms of Use"),shot("terms")])
case("recovery",launch()+[scroll("Forgot password.*"),tap("Forgot password.*"),see("Send Code"),shot("recovery")])
case("guest-matches",guest+[tap("Matches"),see(".*Match Centre.*Results.*"),tap("Past Matches.*"),
    see(".*Season:.*"),shot("season")])
case("guest-clubs",guest+[tap("Clubs.*"),see("My Clubs & Squads"),see("Sign In / Register"),shot("guest-clubs")])
for name,section,check in [
    ("directory","Club Directory","Club Directory"),("standings","League Standings",".*Region:.*"),
    ("featured","Featured","Featured"),("rules","Rules & Regulations","Search regulations"),
    ("market","CS Marketplace.*","For Sale.*"),("discussions","Discussions","Discussions"),
    ("settings","Settings & Help","Appearance & feedback")]:
    case("guest-"+name,guest+menu(section)+[see(check),shot("guest-"+name)])
if not accounts:
    print("BLOCKED: ANDROID_PHASE3_QA unavailable. No signed-in claims.",flush=True)
else:
    for role in ROLES:
        if not case(role+"-login",login(role)+[shot(role+"-home")]):
            continue
        if role=="member":
            case("member-club",[tap("Clubs.*"),scroll(".*Open Club Hub.*"),tap(".*Open Club Hub.*"),
                scroll(".*Training sessions.*"),tap(".*Training sessions.*"),"waitForAnimationToEnd",shot("training")])
            case("member-market",menu("CS Marketplace.*")+[see("Search Marketplace"),tap("Search Marketplace"),
                {"inputText":"bike"},"hideKeyboard",tap("All"),see(".*QA 26-inch Cycle Speedway bike.*"),
                # Tap the title beneath the horizontal image scroller on our fixed Pixel profile.
                {"tapOn":{"point":"43%,61%"}},
                see(".*Back to CS Marketplace.*"),scroll("Questions & Offers.*"),shot("listing")])
            case("member-featured",menu("Featured")+[scroll("Open QA Match day at Alder Vale"),tap("Open QA Match day at Alder Vale"),see(".*Back to Featured.*"),shot("article")])
            case("member-youtube",[scroll(".*Back to Featured.*","UP"),tap(".*Back to Featured.*"),
                see("Featured"),scroll("Open 2025 World Championship Final.*"),
                tap("Open 2025 World Championship Final.*"),scroll("Load YouTube player"),
                see("Load YouTube player"),tap("Load YouTube player"),scroll("Close player"),scroll("Open on YouTube"),
                {"waitForAnimationToEnd":{"timeout":5000}},shot("youtube")])
            case("member-instagram",[scroll(".*Back to Featured.*","UP"),tap(".*Back to Featured.*"),
                see("Featured"),scroll("Open Cycle Speedway with Harleigh Rochester"),
                tap("Open Cycle Speedway with Harleigh Rochester"),scroll("Load Instagram player"),
                tap("Load Instagram player"),scroll("Close player"),scroll("Open on Instagram"),"waitForAnimationToEnd",shot("instagram")])
            case("member-standings",menu("League Standings")+[see(".*League:.*"),tap(".*League:.*"),
                scroll("QA Winter Test League"),tap("QA Winter Test League"),see(".*QA Alder Vale A.*"),shot("member-table")])
            case("member-championship",[tap("Matches"),see("Upcoming"),scroll("December 2026, [0-9]+ matches"),
                tap("December 2026, [0-9]+ matches"),scroll(".*Open championship.*"),tap(".*Open championship.*"),
                see("Overview"),tap("Schedule"),tap("Progression"),tap("Results"),shot("championship")])
        elif role=="secretary":
            case("secretary-membership",[tap("Clubs.*"),scroll(".*Manage Club.*"),tap(".*Manage Club.*"),
                see("Membership requests.*"),tap("Membership requests.*"),see("Membership requests"),shot("requests")])
        elif role=="global":
            case("global-tools",menu("Global Admin")+[see("Permissions.*"),see("Users.*"),shot("global-tools")])
        elif role in ("regional","australia"):
            scope = ["Manage standings"] if role=="regional" else ["QA Southern Dunes CSC","QA Banksia Park CSC"]
            case(role+"-scope",[tap("More"),scroll("My admin tools"),{"assertNotVisible":"Global Admin"},
                tap("My admin tools"),see("Manage fixtures")]+[see(label) for label in scope]+[shot(role+"-scope")])
        elif role=="scorekeeper":
            case("scorekeeper-permissions",[tap("More"),scroll("Settings & Help"),
                {"assertNotVisible":"Global Admin"},{"assertNotVisible":"My admin tools"},tap("Settings & Help"),
                see("Appearance & feedback"),tap("Matches"),see("Past Matches"),tap("Past Matches"),
                scroll("December 2026, [0-9]+ matches"),tap("December 2026, [0-9]+ matches"),
                scroll("Open QA Live Score Practice"),tap("Open QA Live Score Practice"),
                see(".*Update Score / Report.*"),{"assertNotVisible":".*Edit Fixture.*"},
                tap(".*Update Score / Report.*"),scroll("Scoring Mode"),shot("scoring")])
        case(role+"-logout",[tap("Account and settings"),scroll("Sign Out"),tap("Sign Out"),see("Create Account")])
if failures:
    raise SystemExit("Failed cases: "+", ".join(failures))
