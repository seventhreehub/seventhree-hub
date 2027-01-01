import Svg,{Defs,LinearGradient,Stop,Path,Line,Circle} from 'react-native-svg';
import {chartCoordinates} from '../trackMetrics.mjs';
import React, { useState, useEffect } from 'react';
import { Text, View, TouchableOpacity, Animated, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { HubIcon } from '../../HubUI';
import { friendlyDay } from './model.mjs';

export function Reveal({ children, reduced, screen }) {
  const [v] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced) {
      v.setValue(1);
      return;
    }
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 185, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [screen, v, reduced]);
  return (
    <Animated.View
      style={{
        width: '100%',
        maxWidth: 720,
        alignSelf: 'center',
        gap: 10,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }),
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}
export function Numbers({ items }) {
  const { styles: s, BRAND: b } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 }}>
      {items.map(([v, label], i) => (
        <View
          key={label}
          accessible
          accessibilityLabel={label + ', ' + (v == null || v === '—' ? 'Unavailable' : v)}
          style={{
            flex: 1,
            flexBasis: 88,
            padding: 13,
            borderRadius: 17,
            borderWidth: 1,
            borderColor: i ? b.border : b.primary,
            backgroundColor: i ? b.surfaceElevated : b.primary,
          }}
        >
          <Text
            style={{
              fontSize: 25,
              fontWeight: '900',
              color: i ? b.white : b.onPrimary,
              fontVariant: ['tabular-nums'],
              letterSpacing: -0.7,
            }}
          >
            {v ?? '—'}
          </Text>
          <Text style={[s.cardSub, { fontSize: 12, color: i ? b.muted : b.onPrimary, fontWeight: '700' }]}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}
export function Tile({ icon, title, detail, value, press }) {
  const { BRAND: b, styles: s } = useTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={press}
      style={{
        flexGrow: 1,
        flexBasis: 148,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: b.border,
        padding: 16,
        gap: 8,
        backgroundColor: b.surface,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
        <HubIcon name={icon} color={b.accent} />
        <HubIcon name="arrow" color={b.muted} size={18} />
      </View>
      <Text style={s.membershipClub}>{title}</Text>
      {!!value && (
        <Text style={{ fontSize: 23, fontWeight: '900', color: b.white, fontVariant: ['tabular-nums'] }}>
          {value}
        </Text>
      )}
      <Text style={s.cardSub}>{detail}</Text>
    </TouchableOpacity>
  );
}

// Each column is a selectable data point. Horizontal scrolling keeps targets usable.
export function Plot({ rows, time = false }) {
  const { BRAND: b, styles: s } = useTheme();
  const [id, pick] = useState(null);
  const [plotWidth,setPlotWidth]=useState(0);
  const fillId=React.useId().replace(/[^a-z0-9]/gi,"");
  if (!rows.length || rows.some((r) => r.total == null || !Number.isFinite(Number(r.total)) || !r.day)) return null;
  const current = rows.find((r) => r.key === id) || rows[rows.length - 1];
  const lo = Math.min(...rows.map((r) => r.total), ...(time ? [] : [0])),
    hi = Math.max(...rows.map((r) => r.total));
  const label = (r) =>
    friendlyDay(r.day) +
    ' · ' +
    (time ? (r.total / 1000).toFixed(3) + ' s' : r.total + ' pts') +
    ' · ' +
    r.detail;
  const width=Math.max(rows.length*52,plotWidth);
  const points=chartCoordinates(rows,time).map(({x,y})=>({x:x*width/(52*rows.length),y}));
  const line=points.map(({x,y},i)=>(i?'L':'M')+x+' '+y).join(' ');
  const inset=width/(2*rows.length);
  return (
    <View style={{marginVertical:10,padding:12,borderRadius:18,borderWidth:1,borderColor:b.border,backgroundColor:b.bg}}>
      <Text style={s.cardTag}>{time ? 'TIME RANGE · LOWER IS FASTER' : 'CUMULATIVE POINTS'}</Text>
      <Text style={[s.membershipClub,{marginVertical:7,color:b.white,fontSize:16}]} accessibilityLiveRegion="polite">
        {label(current)}
      </Text>
      <ScrollView horizontal onLayout={e=>setPlotWidth(e.nativeEvent.layout.width)} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flex:1, minWidth:width, flexDirection:'row' }}>
          <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,height:120}}>
            <Svg width="100%" height="120" viewBox={'0 0 '+width+' 120'} preserveAspectRatio="none">
              <Defs>
                <LinearGradient id={fillId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={b.primary} stopOpacity={0.42}/>
                  <Stop offset="100%" stopColor={b.primary} stopOpacity={0}/>
                </LinearGradient>
              </Defs>
              {[10,60,110].map(y=><Line key={y} x1={0} x2={width} y1={y} y2={y} stroke={b.border} strokeDasharray="4 5"/>)}
              <Path d={line+' L'+(width-inset)+' 119 L'+inset+' 119 Z'} fill={'url(#'+fillId+')'}/>
              <Path d={line} fill="none" stroke={b.accent} strokeWidth={3} strokeLinejoin="round"/>
              {points.map(({x,y},i)=><Circle key={rows[i].key} cx={x} cy={y} r={rows[i]===current?6:3} fill={b.bg} stroke={b.accent} strokeWidth={3}/>)}
            </Svg>
          </View>
          {rows.map((r, i) => (
            <TouchableOpacity key={r.key} accessibilityLabel={label(r)}
              accessibilityState={{selected:current===r}} accessibilityRole="button" onPress={()=>pick(r.key)}
              style={{flex:1,minWidth:52,alignItems:'center',paddingTop:126,paddingBottom:8}}>
              <Text style={{ color: r === current ? b.accent : b.muted, fontSize: 12, fontWeight: '700' }}>
                {current === r ? '✓ ' : ''}
                {i + 1}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
      <Text style={s.cardSub}>
        {time ? (lo / 1000).toFixed(3) + '–' + (hi / 1000).toFixed(3) + ' s · Attempts' : 'Meetings'} in date
        order · Tap a point to inspect
      </Text>
    </View>
  );
}
