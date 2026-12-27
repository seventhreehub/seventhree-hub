import TouchableOpacity from '../Action';
import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Text, TextInput,  View} from 'react-native';
import {supabase} from '../../supabase';
import {useTheme} from '../../theme';
import {dateTimeLabel} from '../displayDates.mjs';

const pageSize = 25;
const activityLabels = {
  requested: 'Join requested', assigned: 'Membership assigned', approved: 'Request approved',
  returned_to_pending: 'Returned to pending', roles_changed: 'Roles changed', withdrawn: 'Request withdrawn',
  declined: 'Request declined', left: 'Member left', removed: 'Member removed',
};
const rolesLabel = roles => (roles || []).map(role => role.replaceAll('_', ' ')).join(', ');

export function ClubAdminButton({children, onPress, disabled, active = false}) {
  const {styles} = useTheme();
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{disabled: !!disabled, selected: active}}
    onPress={onPress} disabled={disabled} style={[styles.chip, active && styles.chipSelected, disabled && {opacity: 0.55}]}>
    <Text style={styles.chipText}>{children}</Text>
  </TouchableOpacity>;
}

export default function MembershipPanel({club, task, userId, refreshToken, busyId, roleOptions, canRemove, onChange, zone}) {
  const {styles, BRAND, mode} = useTheme();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState(null);
  const [more, setMore] = useState(null);
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState(null);
  const history = task === 'Membership history';
  const pending = task === 'Membership requests';
  // Include identity and search in the view key so a late response cannot appear
  // in a different account, club or filtered list.
  const scope = JSON.stringify([club, task, userId, search, role, refreshToken, retry]);
  const cursor = more?.scope === scope ? more.cursor : null;
  const key = JSON.stringify([scope, cursor]);
  const visible = response?.key === key ? response : null;

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const {data, error} = history
          ? await supabase.rpc('club_membership_activity', {p_club: club, p_before: cursor})
          : await supabase.rpc('club_membership_queue', {
            p_club: club, p_status: pending ? 'pending' : 'approved', p_search: search, p_role: role, p_after: cursor,
          });
        if (!active) return;
        setResponse(previous => ({
          scope, key, failed: !!error,
          rows: error ? [] : [...(cursor !== null && previous?.scope === scope ? previous.rows : []), ...(data || [])],
          hasMore: !error && data?.length === pageSize,
        }));
      } catch {
        if (active) setResponse({key, scope, failed: true, rows: [], hasMore: false});
      }
    }, search ? 200 : 0);
    return () => {active = false; clearTimeout(timer);};
  }, [club, scope, key, history, pending, search, role, cursor]);

  return <View style={[styles.card,{gap:10}]}>
    {history ? <Text style={styles.cardSub}>Activity recorded since this workflow was introduced. A former member’s name is hidden.</Text> : <>
      <TextInput accessibilityLabel="Search club members" style={styles.input} placeholder="Search by member name"
        keyboardAppearance={mode} maxLength={80} placeholderTextColor={BRAND.muted} value={search} onChangeText={setSearch} />
      {!pending && <View style={styles.rolePickRow}>
        {[[null, 'All roles'], ['rider', 'Riders'], ['volunteer', 'Volunteers'], ['spectator', 'Spectators'],
          ['manager', 'Managers'], ['club_secretary', 'Secretaries']].map(([value, label]) =>
          <ClubAdminButton key={label} active={role === value} onPress={() => setRole(value)}>{label}</ClubAdminButton>)}
      </View>}
    </>}
    <ClubAdminButton disabled={Boolean(busyId)} onPress={() => setRetry(value => value + 1)}>Refresh</ClubAdminButton>
    {!visible ? <ActivityIndicator accessibilityLabel="Loading membership information" /> :
      visible.failed ? <Text accessibilityLiveRegion="polite" style={styles.notice}>Membership information is unavailable. Check your access and refresh.</Text> :
      !visible.rows.length ? <Text style={styles.cardSub}>{history ? 'No recorded membership activity.' : search || role ? 'No matching members.' : pending ? 'No pending requests.' : 'No approved members.'}</Text> :
        visible.rows.map(row => {
          if (history) return <View key={row.id} style={styles.sectionRow}>
            <Text style={styles.membershipClub}>{activityLabels[row.action]} · {row.member_name || 'Former or unavailable member'}</Text>
            <Text style={styles.cardSub}>{dateTimeLabel(row.happened_at, zone)}</Text>
            {!!(row.next_roles || row.previous_roles)?.length && <Text style={styles.cardSub}>{rolesLabel(row.next_roles || row.previous_roles)}</Text>}
          </View>;
          const options = roleOptions(row);
          const disabled = Boolean(busyId);
          return <View key={row.id} style={styles.sectionRow}>
            <Text style={styles.membershipClub}>{row.full_name || 'Member'}</Text>
            <Text style={styles.byline}>{rolesLabel(row.roles) || 'No role tags'}</Text>
            {busyId === row.id && <Text accessibilityLiveRegion="polite" style={styles.cardSub}>Saving membership decision…</Text>}
            {!!options.length && <View style={styles.rolePickRow}>
              {pending ? <>
                <ClubAdminButton disabled={disabled} onPress={() => onChange(row, 'approve')}>Approve</ClubAdminButton>
                <ClubAdminButton disabled={disabled} onPress={() => onChange(row, 'decline')}>Decline</ClubAdminButton>
              </> : <>
                {!row.is_junior && options.map(tag =>
                  <ClubAdminButton key={tag} active={row.roles?.includes(tag)} disabled={disabled}
                    onPress={() => onChange(row, 'roles', tag)}>{tag.replaceAll('_', ' ')}</ClubAdminButton>)}
                {row.is_junior && canRemove(row) && <ClubAdminButton disabled={disabled}
                  onPress={() => onChange(row, 'guardian')}>Withdraw guardian permission</ClubAdminButton>}
                {canRemove(row) && <ClubAdminButton disabled={disabled} onPress={() => onChange(row, 'remove')}>Remove member</ClubAdminButton>}
              </>}
            </View>}
          </View>;
        })
    }
    {visible?.hasMore && <ClubAdminButton onPress={() => setMore({scope, cursor: visible.rows.at(-1).id})}>
      Load more
    </ClubAdminButton>}
  </View>;
}
