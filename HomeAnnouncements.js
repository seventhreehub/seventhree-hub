import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from './theme';

export default function HomeAnnouncements({
  isGuest,
  announcements,
  clubs,
  canDelete,
  onOpenClub,
  onDismiss,
  onDelete,
}) {
  const { BRAND, styles } = useTheme();
  if (isGuest || !announcements.length) return null;

  return (
    <View>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Club Announcements</Text>
      {announcements.slice(0, 4).map((ann) => {
        const clubName = clubs.find((c) => c.id === ann.club_id)?.name || 'Club';
        const allowDelete = canDelete(ann);

        return (
          <View key={ann.id} style={[styles.card, styles.cardHighlight]}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => onOpenClub(ann.club_id)}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.cardTag}>📣 {clubName.toUpperCase()}</Text>
                <Text style={styles.backBtnText}>Open Club →</Text>
              </View>
              <Text style={styles.cardTitle}>{ann.title}</Text>
              <Text style={[styles.postBody, { marginTop: 4, fontSize: 14 }]}>
                {ann.body}
              </Text>
            </TouchableOpacity>

            <View
              style={[
                styles.rowBetween,
                {
                  marginTop: 12,
                  paddingTop: 10,
                  borderTopWidth: 1,
                  borderTopColor: BRAND.border,
                },
              ]}
            >
              <TouchableOpacity
                style={[styles.smallOrangeBtn, { backgroundColor: BRAND.solidNeutral }]}
                onPress={() => onDismiss(ann.id)}
              >
                <Text style={styles.smallOrangeBtnText}>✕ Dismiss</Text>
              </TouchableOpacity>

              {allowDelete && (
                <TouchableOpacity
                  style={[styles.smallOrangeBtn, { backgroundColor: BRAND.solidRed }]}
                  onPress={() => onDelete(ann)}
                >
                  <Text style={styles.smallOrangeBtnText}>🗑 Delete</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}
