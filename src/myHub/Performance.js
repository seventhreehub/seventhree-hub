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
  if (!rows.length || rows.some((r) => r.total == null || !r.day)) return null;
  const current = rows.find((r) => r.key === id) || rows[rows.length - 1];
  const lo = Math.min(...rows.map((r) => r.total), ...(time ? [] : [0])),
    hi = Math.max(...rows.map((r) => r.total));
  const label = (r) =>
    friendlyDay(r.day) +
    ' · ' +
    (time ? (r.total / 1000).toFixed(3) + ' s' : r.total + ' pts') +
    ' · ' +
    r.detail;
  return (
    <View style={{marginVertical:10,padding:12,borderRadius:18,borderWidth:1,borderColor:b.border,backgroundColor:b.bg}}>
      <Text style={s.cardTag}>{time ? 'TIME RANGE · LOWER IS FASTER' : 'CUMULATIVE POINTS'}</Text>
      <Text style={[s.membershipClub,{marginVertical:7,color:b.white,fontSize:16}]} accessibilityLiveRegion="polite">
        {label(current)}
      </Text>
      <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flex: 1, flexDirection: 'row', minWidth: rows.length * 52 }}>
          {rows.map((r, i) => (
            <TouchableOpacity
              key={r.key}
              accessibilityLabel={label(r)}
              accessibilityState={{ selected: current === r }}
              accessibilityRole="button"
              onPress={() => pick(r.key)}
              style={{ flex: 1, minWidth: 52, alignItems: 'center', gap: 4, paddingVertical: 6 }}
            >
              <View
                style={{
                  width: '78%',
                  height: 108,
                  backgroundColor: b.surfaceElevated,
                  borderRadius: 8,
                  borderWidth: current === r ? 1 : 0,
                  borderColor: b.accent,
                  overflow:'hidden',
                  justifyContent: 'flex-end',
                }}
              >
                <View
                  style={{
                    height: (time ? 14 : 3) + ((time ? 90 : 101) * (r.total - lo)) / (hi - lo || 1),
                    backgroundColor: r === current ? b.primary : b.accent,
                    opacity: r === current ? 1 : 0.52,
                    borderRadius: 6,
                  }}
                />
              </View>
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
        order · Tap a bar to inspect
      </Text>
    </View>
  );
}
