import { dateTimeLabel } from './src/displayDates.mjs';

// Canonical fixture time module. The separate Site source uses an exact copy.
const suggested = [
  ['Europe/London','United Kingdom · London'], ['Europe/Warsaw','Poland · Warsaw'],
  ['Australia/Adelaide','South Australia · Adelaide'], ['Australia/Perth','Western Australia · Perth'],
  ['Australia/Sydney','New South Wales · Sydney'], ['Australia/Melbourne','Victoria · Melbourne'],
  ['Australia/Brisbane','Queensland · Brisbane'], ['Australia/Hobart','Tasmania · Hobart'],
  ['Australia/Darwin','Northern Territory · Darwin'], ['Australia/Broken_Hill','Broken Hill'],
  ['Pacific/Auckland','New Zealand · Auckland'], ['Europe/Dublin','Ireland · Dublin'],
  ['Europe/Amsterdam','Netherlands · Amsterdam'], ['Europe/Stockholm','Sweden · Stockholm'],
  ['America/New_York','Eastern US · New York'], ['America/Chicago','Central US · Chicago'],
  ['America/Denver','Mountain US · Denver'], ['America/Los_Angeles','Pacific US · Los Angeles'],
  ['UTC','Coordinated Universal Time'],
];
const names = new Map(suggested);
const formats = new Map();
function formatter(zone, kind) {
  const key = zone + '/' + kind;
  if (!formats.has(key)) {
    const options = {
      parts:{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'},
      date:{weekday:'short',day:'numeric',month:'short',year:'numeric'},
      shortDate:{weekday:'short',day:'numeric',month:'short'},
      month:{month:'long',year:'numeric'},
      time:{hour:'2-digit',minute:'2-digit',hourCycle:'h23'},
      shortZone:{timeZoneName:'short'},
    };
    formats.set(key,new Intl.DateTimeFormat(kind==='shortZone'&&zone.startsWith('Australia/')?'en-AU':'en-GB',{timeZone:zone,...options[kind]}));
  }
  return formats.get(key);
}
export function validZone(zone) {
  if (!zone || typeof zone !== 'string') return false;
  try { formatter(zone,'parts'); return true; } catch { return false; }
}
export function deviceZone() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return validZone(zone) ? zone : 'UTC';
}
let availableZones;
export function zoneOptions(extra = []) {
  availableZones ??= [...names.keys()].filter(validZone).concat(Intl.supportedValuesOf?.('timeZone') || []);
  const all = [...new Set([...availableZones,...extra.filter(validZone)])];
  return all.map(id=>({id,label:names.get(id) || id.split('/').slice(1).reverse().join(' · ').replaceAll('_',' ')}));
}
export function defaultFixtureZone(host, competition, override) {
  return [override,host?.track_timezone,competition?.fixture_timezone].find(validZone);
}
function date(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isFinite(+d) ? d : null;
}
function parts(value, zone) {
  const p = Object.fromEntries(formatter(zone,'parts').formatToParts(value).map(({type,value})=>[type,Number(value)]));
  return [p.year,p.month,p.day,p.hour,p.minute,p.second];
}
function utc([year,month,day,hour,minute,second=0]) {
  const value = new Date(0);
  value.setUTCFullYear(year,month-1,day);
  value.setUTCHours(hour,minute,second,0);
  return value;
}
// A UTC-shaped Date carries the requested track wall clock through native controls.
// It does not become a fixture timestamp until wallCandidates resolves it.
export function wallFromInstant(value, zone) {
  const d = date(value);
  return d ? utc(parts(d,zone)) : null;
}
export function wallInput(day, time) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !/^\d\d:\d\d$/.test(time)) return null;
  const value = date(day+'T'+time+':00Z');
  return value && value.toISOString().slice(0,16)===day+'T'+time ? value : null;
}
export function wallCandidates(wall, zone) {
  if (!date(wall) || !validZone(zone)) return [];
  const offsets = new Set();
  for (let hour=-48;hour<=48;hour+=6) {
    const sample = new Date(+wall+hour*3600000);
    offsets.add(+utc(parts(sample,zone)) - (+sample-sample.getUTCMilliseconds()));
  }
  return [...offsets].map(offset=>new Date(+wall-offset)).filter(instant=>+wallFromInstant(instant,zone)===+wall).sort((a,b)=>a-b);
}
export function clockLabel(instant, zone) {
  const d = date(instant);
  if (!d) return '';
  const time = formatter(zone,'time').format(d);
  const abbreviation = formatter(zone,'shortZone').formatToParts(d).find(p=>p.type==='timeZoneName')?.value;
  return time+' '+(abbreviation || zone);
}
export function fixtureDisplay(event, viewer = deviceZone()) {
  const d = date(event?.event_timestamp);
  const trackZone = event?.event_timezone;
  if (!d || !validZone(trackZone)) {
    return { compact:event?.event_date || 'Date TBC', time:null, shortDate:null, track:null, local:null };
  }
  const zone = validZone(viewer) ? viewer : 'UTC';
  const label = z=>dateTimeLabel(d,z)+' · '+clockLabel(d,z);
  const canonical = z=>formatter(z,'parts').resolvedOptions().timeZone;
  return {
    compact:label(zone), time:formatter(zone,'time').format(d),shortDate:dateTimeLabel(d,zone),
    track:label(trackZone), local:canonical(trackZone)===canonical(zone) ? null : label(zone),
  };
}
export function trackDateKey(event) {
  const d=date(event.event_timestamp);
  if (!d) return null;
  const [year,month,day]=parts(d,validZone(event.event_timezone)?event.event_timezone:'UTC');
  return [String(year).padStart(4,'0'),String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
}
export function trackYear(event) {
  const d=date(event.event_timestamp);
  return d ? parts(d,validZone(event.event_timezone)?event.event_timezone:'UTC')[0] : null;
}
export function trackMonth(event) {
  const d=date(event.event_timestamp);
  return d ? formatter(validZone(event.event_timezone)?event.event_timezone:'UTC','month').format(d) : 'Date TBC';
}
const escapeIcs = s=>String(s||'').replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[;,]/g,'\\$&');
const icsStamp = d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
function fold(line) {
  let current='', length=0;
  const lines=[];
  for (const char of line) {
    const n=char.codePointAt(0);
    const bytes=n<=0x7f?1:n<=0x7ff?2:n<=0xffff?3:4;
    if(length+bytes>75){lines.push(current); current=' ';length=1;}
    current+=char;
    length+=bytes;
  }
  return [...lines,current].join('\r\n');
}
export function fixtureCalendar(event, now = new Date()) {
  const starts=date(event.event_timestamp);
  if (!starts || !validZone(event.event_timezone)) return null;
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SevenThree Hub//Fixtures//EN','BEGIN:VEVENT',
    'UID:'+escapeIcs(event.id)+'@seventhreehub','DTSTAMP:'+icsStamp(now),'DTSTART:'+icsStamp(starts),
    'SUMMARY:'+escapeIcs(event.title),'LOCATION:'+escapeIcs(event.venue),
    'DESCRIPTION:'+escapeIcs('Track time: '+fixtureDisplay(event,event.event_timezone).track),
    'END:VEVENT','END:VCALENDAR','',
  ].map(fold).join('\r\n');
}

export function legacyTrackLabel(wall) {
  const i = wall.getUTCDay();
  const m = wall.getUTCMonth();
  const stamp = wall.toISOString();
  return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]+' '+wall.getUTCDate()+' '+
    ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m]+' '+
    stamp.slice(0,4)+' • '+stamp.slice(11,16);
}

export function reminderSlots(instant, now) {
  const starts = date(instant);
  if (!starts) return [];
  return [{tag:'day',hours:24,text:'in 24 hours'},{tag:'hours',hours:2,text:'in 2 hours'}]
    .map(slot=>({...slot,when:+starts-slot.hours*3600000}))
    .filter(slot=>slot.when>now+60000);
}
