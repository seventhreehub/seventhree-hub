import {perMeeting} from './src/trackMetrics.mjs';
import React, {useMemo} from 'react';
import {Text, Pressable, View, useWindowDimensions} from 'react-native';
import {ClubBadge} from './HubUI';
import {useTheme} from './theme';
import {standingsLayout} from './src/sportsPresentation.mjs';

export function useStandingsLayout(rows) {
  const {width, fontScale} = useWindowDimensions();
  return useMemo(() => standingsLayout(width, fontScale, rows), [width, fontScale, rows]);
}

export function StandingsHeader({layout}) {
  const {styles, BRAND} = useTheme();
  if (layout.stacked) return null;
  return <View style={[styles.tableLine,{backgroundColor:BRAND.bg,borderRadius:10,marginTop:10,paddingVertical:9}]}>
    <Text style={[styles.tableLabel, {flex:1}]}>Position / Team</Text>
    <Text style={[styles.tableLabel, {width:layout.playedWidth, textAlign:'right'}]} accessibilityLabel="Played">P</Text>
    <Text style={[styles.tableLabel, {width:layout.pointsWidth, textAlign:'right'}]} accessibilityLabel="League points">Pts</Text>
  </View>;
}

export function StandingsLine({row, position, logoUrl, layout}) {
  const {styles, BRAND} = useTheme();
  const {stacked, pointsWidth, playedWidth} = layout;
  const leader = Number(position) === 1;
  const race = row.race_points;
  const label = [position != null && 'Position '+position, row.team_name, row.played+' played',
    race != null && race+' race points', row.league_points+' league points'].filter(Boolean).join(', ');
  const [open,toggle]=React.useState(false);
  const league=perMeeting(row.league_points,row.played);
  const average=perMeeting(race,row.played);
  const detail=[league!=null&&league+' league pts',average!=null&&average+' race pts'].filter(Boolean).join(' · ');
  return <View>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} accessibilityHint="Shows average points per meeting" onPress={()=>toggle(!open)} accessible accessibilityLabel={label} style={[
    styles.tableLine, stacked && {flexDirection:'column', alignItems:'stretch'},
    {borderRadius:14,backgroundColor:leader?BRAND.highlight:BRAND.surfaceElevated,borderWidth:1,borderColor:leader?BRAND.highlightBorder:BRAND.border,paddingHorizontal:7,paddingVertical:10},
  ]}>
    <View style={[{flexDirection:'row', alignItems:'center', gap:6}, !stacked && {flex:1}]}>
      <View style={{minWidth:26,paddingHorizontal:4,paddingVertical:6,borderRadius:8,backgroundColor:leader?BRAND.orangeSoft:BRAND.bg,alignItems:'center'}}><Text style={[styles.tableNumber,{color:leader?BRAND.accent:BRAND.muted,textAlign:'center',fontWeight:'900'}]}>{position}</Text></View>
      <ClubBadge name={row.team_name} logoUrl={logoUrl} size={28}/>
      <View style={{flex:1}}>
        <Text style={styles.membershipClub}>{row.team_name} <Text style={{color:BRAND.accent}}>{open?'−':'+'}</Text></Text>
        {race != null && <Text style={styles.cardSub}>{race} race points</Text>}
        {layout.maxPoints>0&&Number(row.league_points)>=0&&row.league_points!=null&&
          <View accessible={false} style={{height:4,backgroundColor:BRAND.border,marginTop:6,borderRadius:3}}>
            <View style={{height:4,width:(100*Number(row.league_points)/layout.maxPoints)+'%',backgroundColor:leader?BRAND.primary:BRAND.muted,borderRadius:3}}/>
          </View>}
      </View>
    </View>
    <View style={{flexDirection:'row', flexWrap:'wrap', alignItems:'baseline', justifyContent:'space-between'}}>
      <Text style={[styles.tableNumber, stacked ? {flexShrink:1} : {width:playedWidth}]}>{row.played}{stacked && ' played'}</Text>
      <Text style={[styles.tablePoints, stacked ? {flexShrink:1} : {width:pointsWidth},{color:leader?BRAND.accent:BRAND.white,fontWeight:'900'}]}>{row.league_points}{stacked && ' pts'}</Text>
    </View>
    </Pressable>
    {open&&<View style={{padding:12,backgroundColor:BRAND.bg,borderRadius:12}}>
      <Text style={styles.cardTag}>PER MEETING</Text>
      <Text style={styles.membershipClub}>{detail||'Average unavailable'}</Text>
    </View>}
  </View>;
}
