import React from 'react';
import { Text } from 'react-native';
import { useTheme } from './theme';
import { LEGAL_LAST_UPDATED } from './legal';

// Renders a list of { heading, body } sections using the app's card styles.
export default function LegalText({ sections }) {
  const {styles}=useTheme();
  return (
    <>
      <Text style={[styles.cardSub, { marginBottom: 12 }]}>Last updated {LEGAL_LAST_UPDATED}</Text>
      {sections.map((s) => (
        <React.Fragment key={s.heading}>
          <Text style={styles.membershipClub}>{s.heading}</Text>
          <Text style={[styles.cardSub, { marginBottom: 12 }]}>{s.body}</Text>
        </React.Fragment>
      ))}
    </>
  );
}
