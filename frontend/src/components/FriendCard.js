import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing } from '../styles/theme';

export const FriendCard = ({ friend, onViewSchedule, onMessage }) => {
  const onCampus = friend.on_campus_today !== false;
  const isFree = friend.is_free && onCampus;

  let badgeBg = colors.warningLight;
  let dotColor = colors.warning;
  let badgeText = 'IN CLASS';

  if (!onCampus) {
    badgeBg = '#E2E8F0';
    dotColor = '#64748B';
    const statusLower = (friend.status_text || '').toLowerCase();
    if (statusLower.includes('finished') || statusLower.includes('left campus')) {
      badgeText = 'LEFT CAMPUS';
    } else if (statusLower.includes('not on campus')) {
      badgeText = 'NOT ON CAMPUS YET';
    } else {
      badgeText = 'NOT COMING TODAY';
    }
  } else if (isFree) {
    badgeBg = colors.successLight;
    dotColor = colors.success;
    badgeText = 'FREE ON CAMPUS';
  }

  return (
    <View style={[styles.card, !onCampus && styles.cardOffCampus]}>
      <View style={styles.topRow}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.name}>{friend.full_name}</Text>
          <Text style={styles.studentId}>ID: #{friend.student_id}</Text>
        </View>

        <View style={styles.badgeColumn}>
          <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
            <View style={[styles.statusDot, { backgroundColor: dotColor }]} />
            <Text style={[styles.statusBadgeText, { color: dotColor }]}>
              {badgeText}
            </Text>
          </View>

          {/* Campus GPS Verification Badge */}
          {friend.at_campus_gps === true && (
            <View style={styles.gpsBadgeAtEue}>
              <Text style={styles.gpsBadgeTextAtEue}>📍 At EUE</Text>
            </View>
          )}
          {friend.at_campus_gps === false && (
            <View style={styles.gpsBadgeAway}>
              <Text style={styles.gpsBadgeTextAway}>📍 Away from EUE</Text>
            </View>
          )}
        </View>
      </View>

      <Text style={styles.statusDetail}>{friend.status_text}</Text>

      <View style={styles.actionRow}>
        {onMessage && (
          <TouchableOpacity
            style={styles.messageBtn}
            onPress={() => onMessage(friend)}
            accessibilityLabel={`Message ${friend.full_name}`}
          >
            <Text style={styles.messageBtnText}>💬 Message</Text>
          </TouchableOpacity>
        )}
        {onViewSchedule && (
          <TouchableOpacity
            style={styles.viewScheduleBtn}
            onPress={() => onViewSchedule(friend)}
            accessibilityLabel="View Timetable & Free Slots"
          >
            <Text style={styles.viewScheduleText}>Timetable & Free Slots →</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardOffCampus: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  badgeColumn: {
    alignItems: 'flex-end',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  studentId: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 5,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  gpsBadgeAtEue: {
    backgroundColor: '#DCFCE7',
    borderColor: '#22C55E',
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
  },
  gpsBadgeTextAtEue: {
    color: '#15803D',
    fontSize: 10,
    fontWeight: '800',
  },
  gpsBadgeAway: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
  },
  gpsBadgeTextAway: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
  },
  statusDetail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginVertical: spacing.xs,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexWrap: 'wrap',
    gap: 8,
  },
  messageBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
  },
  messageBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  viewScheduleBtn: {
    paddingVertical: 7,
    justifyContent: 'center',
    minHeight: 36,
  },
  viewScheduleText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
});
