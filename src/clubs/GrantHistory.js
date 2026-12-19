import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Text, View} from 'react-native';
import {supabase} from '../../supabase';
import {useTheme} from '../../theme';
import {dateTimeLabel} from '../displayDates.mjs';
import {ClubAdminButton} from './MembershipPanel';

export default function GrantHistory({userId, activeGrants, describe, zone}) {
  const {styles} = useTheme();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setResult(null);
      try {
        const {data, error} = await supabase.from('admin_grants')
          .select('id,permission,scope_type,scope_value,granted_at,revoked_at')
          .eq('user_id', userId).not('revoked_at', 'is', null).order('revoked_at', {ascending: false})
          .limit(25).abortSignal(controller.signal);
        if (!controller.signal.aborted) setResult({data: data || [], failed: !!error});
      } catch {
        if (!controller.signal.aborted) setResult({failed: true});
      }
    }, 0);
    return () => {clearTimeout(timer); controller.abort();};
  }, [userId, activeGrants, open]);
  return <View>
    <ClubAdminButton active={open} onPress={() => setOpen(value => !value)}>
      {open ? 'Hide revoked permissions' : 'Show revoked permissions'}
    </ClubAdminButton>
    {open && (!result ? <ActivityIndicator accessibilityLabel="Loading revoked permissions" /> :
      result.failed ? <Text style={styles.cardSub}>Permission history is unavailable.</Text> :
      !result.data.length ? <Text style={styles.cardSub}>No revoked permissions.</Text> :
        result.data.map(grant => <View key={grant.id} style={styles.adminMemberBox}>
          <Text style={styles.membershipClub}>{describe(grant)}</Text>
          <Text style={styles.cardSub}>Revoked {dateTimeLabel(grant.revoked_at, zone)}</Text>
        </View>))}
  </View>;
}
