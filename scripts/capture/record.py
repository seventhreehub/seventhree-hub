import re,time,subprocess,xml.etree.ElementTree as ET,os
from pathlib import Path
out=Path("evidence")
out.mkdir(exist_ok=True)
def adb(*args):
 return subprocess.check_output(['adb',*map(str,args)],timeout=20)
def shell(*cmd):return adb('shell',*cmd)
def snap(k): (out/(k+'.png')).write_bytes(adb('exec-out','screencap','-p'))
def find(label,screen):
 time.sleep(1.4)
 for i in range(4):
  snap(screen)
  try:
   shell('uiautomator','dump','/sdcard/state.xml')
   nodes=ET.fromstring(adb('exec-out','cat','/sdcard/state.xml'))
   for n in nodes.iter('node'):
    if any(label in n.get(a,'') for a in ['text','content-desc']):
     x,y,r,b=map(int,re.findall(r'-?\d+',n.get('bounds')))
     if b>y and r>x and (label!="Le Fevre" or y>300):return ((x+r)//2,(y+b)//2)
  except Exception: pass
  time.sleep(1)
 raise RuntimeError(screen)
def tap(xy):shell('input','tap',*xy)
def start():
 shell('am','force-stop','com.seventhreehub.app')
 shell('am','start','-n','com.seventhreehub.app/.MainActivity')
 time.sleep(7)
 tap(find('Open all sections','initial'))
 tap(find('Club Directory','menu'))
 time.sleep(2)
def run():
 start()
 australia=find('Australia','directory')
 tap(australia)
 club=find('Le Fevre','clubs')
 tap(club)
 news=find('Announcements','hub')
 tap(news)
 back=find('Club Hub','news')
 tap(back)
 find('Announcements','again')
 # Warm logos before each take.
 def reset():
  tap(find('Back to Australia','back'))
  tap(find('Back to Countries','countries'))
  find('Australia','ready')
  time.sleep(1)
 def take():
  for seconds,where in [(3.5,australia),(4,club),(5,news),(7,back)]:
   time.sleep(seconds)
   tap(where)
  time.sleep(5)
 reset()
 for n in range(2):
  dest='/sdcard/take%d.mp4'%n
  proc=subprocess.Popen(['adb','shell','screenrecord','--size','1080x1920','--bit-rate','12000000','--time-limit','27',dest])
  time.sleep(.7)
  take()
  proc.wait(timeout=15)
  subprocess.run(['adb','pull',dest,str(out)],timeout=20)
  snap('end'+str(n))
  reset()
 # Independent emulator video path in case the system image lacks AVC encoding.
 path='/tmp/native.webm'
 print(adb('emu','screenrecord','start','--time-limit','35',path)[:120])
 time.sleep(1)
 take()
 print(adb('emu','screenrecord','stop')[:120])
 time.sleep(2)
 if Path(path).exists(): __import__('shutil').copyfile(path,out/'native.webm')
run()
