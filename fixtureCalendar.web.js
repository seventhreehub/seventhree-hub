import { fixtureCalendar } from './fixtureTimes.mjs';

export async function shareFixtureCalendar(event) {
  const content=fixtureCalendar(event);
  if (!content) return false;
  const url=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='seven-three-fixture.ics';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  return true;
}
