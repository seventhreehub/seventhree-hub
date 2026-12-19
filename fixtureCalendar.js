import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { fixtureCalendar } from './fixtureTimes.mjs';

export async function shareFixtureCalendar(event) {
  const content=fixtureCalendar(event);
  if (!content || !(await Sharing.isAvailableAsync())) return false;
  const name=String(event.id).replace(/[^A-Za-z0-9-]/g,'').slice(0,80);
  const file=new File(Paths.cache,`seven-three-${name}.ics`);
  file.create({overwrite:true});
  file.write(content);
  await Sharing.shareAsync(file.uri,{mimeType:'text/calendar',UTI:'com.apple.ical.ics',dialogTitle:'Save fixture to calendar'});
  return true;
}
