import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { supabase } from '../../supabase';
import { fixtureDisplay, trackDateKey } from '../../fixtureTimes.mjs';
import ResultsExports from './ResultsExports';
import { dateLabel } from '../displayDates.mjs';
import { legacyResultRows } from './report.mjs';

export default function FixtureExports({ fixture, clubs, clubNames, clubLogos, styles, brand, localLink, canEdit, nowMs }) {
  const [published,setPublished]=useState(false);
  useEffect(()=>{
    let active=true;
    if (!fixture.is_live && (fixture.result_summary || fixture.individual_scores?.length)) {
      supabase.rpc('fixture_has_official_result',{p_event:fixture.id}).then(({data})=>{if (active) setPublished(data===true);});
    }
    return ()=>{active=false;};
  },[fixture.id,fixture.is_live,fixture.result_summary,fixture.individual_scores]);
  const times=fixtureDisplay(fixture);
  if (fixture.is_live) return null;
  const isFuture=fixture.event_timestamp && Date.parse(fixture.event_timestamp)>=nowMs;
  if (isFuture && !fixture.result_summary && !fixture.individual_scores?.length) {
    const report={title:fixture.title,subtitle:'Upcoming fixture · '+(fixture.competition || 'Cycle Speedway'),
      columns:['Fixture','Track time','Venue'],rows:[[clubNames.length?clubNames.join(' / '):fixture.title,times.track||times.compact,fixture.venue]],
      footer:'Track time shown',url:localLink};
    return <ResultsExports report={report} brand={brand} styles={styles}/>;
  }
  if (!published) return null;
  const rows=legacyResultRows(fixture,clubs,clubNames);
  const report={title:fixture.title,subtitle:[fixture.competition,dateLabel(trackDateKey(fixture)),fixture.venue].filter(Boolean).join(' · '),
    logos:clubLogos,
    columns:fixture.score_mode==='individual'?['Rider label','Points']:['Club','Score'],
    rows:rows.length?rows:[['Official result available in the app','']],
    note:fixture.score_mode==='individual'?'Rider names are omitted from legacy exports.':'',
    footer:'Official result',url:localLink};
  return <View>
    {!rows.length && <Text style={styles.cardSub}>The original result is available in the app. This format does not have exportable score rows.</Text>}
    <ResultsExports report={report} brand={brand} styles={styles} allowNote={canEdit}/>
  </View>;
}
