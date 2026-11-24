import React, { useState, useEffect, useContext, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { api } from '../services/api';
import { CourseCard } from '../components/CourseCard';
import { FriendCard } from '../components/FriendCard';
import { InviteFriendsBanner } from '../components/InviteFriendsBanner';
import { colors, spacing } from '../styles/theme';
import { formatTime12h } from '../utils/timeFormat';

const getCairoTimeStr = () => {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Cairo',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch (e) {
    return new Date().toLocaleTimeString();
  }
};

export const DashboardScreen = ({ navigation }) => {
  const { user } = useContext(AuthContext);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [friendFilter, setFriendFilter] = useState('ALL'); // 'ALL' | 'FREE' | 'IN_CLASS' | 'OFF_CAMPUS'

  // Live ticking Cairo clock
  const [liveClock, setLiveClock] = useState(getCairoTimeStr());
  useEffect(() => {
    const clockTimer = setInterval(() => {
      setLiveClock(getCairoTimeStr());
    }, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  // Time-shift state: 'NOW' | 'NEXT_BREAK' | 'TOMORROW'
  const [timeMode, setTimeMode] = useState('NOW');
  const [tomorrowTime, setTomorrowTime] = useState('10:00');

  // Campus GPS Location Sharing state
  const [locationSharing, setLocationSharing] = useState(false);
  const [isAtCampus, setIsAtCampus] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);

  const fetchDashboard = useCallback(async (mode = timeMode, tTime = tomorrowTime) => {
    try {
      let dayOffset = 0;
      let targetTime = null;

      if (mode === 'NEXT_BREAK') {
        const d = new Date();
        d.setMinutes(d.getMinutes() + 90);
        const h = String(d.getHours()).padStart(2, '0');
        const m = String(d.getMinutes()).padStart(2, '0');
        targetTime = `${h}:${m}`;
      } else if (mode === 'TOMORROW') {
        dayOffset = 1;
        targetTime = tTime || '10:00';
      }

      const data = await api.dashboard.getDashboard(dayOffset, targetTime);
      setDashboardData(data);
      if (data?.my_status) {
        setLocationSharing(Boolean(data.my_status.share_location));
        setIsAtCampus(data.my_status.at_campus_gps);
      }
    } catch (err) {
      console.warn("Failed to load dashboard:", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [timeMode, tomorrowTime]);

  const handleToggleLocation = async () => {
    if (locationSharing) {
      // Turn OFF / Close location
      try {
        setLocationLoading(true);
        await api.users.updateLocation({ share_location: false });
        setLocationSharing(false);
        setIsAtCampus(null);
        if (typeof window !== 'undefined' && window.alert) {
          window.alert('📍 Campus location closed. Your location is no longer visible to friends.');
        } else {
          Alert.alert('📍 Location Closed', 'Your campus location is no longer visible to friends.');
        }
        fetchDashboard();
      } catch (err) {
        Alert.alert('Error', err.message || 'Failed to close location.');
      } finally {
        setLocationLoading(false);
      }
    } else {
      // Turn ON
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        Alert.alert('Geolocation Unsupported', 'Your browser does not support location services.');
        return;
      }

      setLocationLoading(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const res = await api.users.updateLocation({
              share_location: true,
              latitude,
              longitude,
            });
            setLocationSharing(true);
            setIsAtCampus(res.is_at_campus);
            const msg = res.is_at_campus
              ? '✅ Verified! You are within 1.5 km of the EUE campus. Friends can see you are on campus.'
              : '📍 Location updated. You are currently away from the EUE campus.';
            if (typeof window !== 'undefined' && window.alert) {
              window.alert(msg);
            } else {
              Alert.alert('Campus Location', msg);
            }
            fetchDashboard();
          } catch (err) {
            Alert.alert('Error', err.message || 'Failed to verify location with server.');
          } finally {
            setLocationLoading(false);
          }
        },
        (error) => {
          setLocationLoading(false);
          let errText = 'Location access denied or unavailable.';
          if (error.code === 1) {
            errText = 'Permission was denied. Please allow location permissions in your browser settings to verify campus presence.';
          } else if (error.code === 2) {
            errText = 'Position unavailable. Please ensure GPS/Location is enabled on your device.';
          } else if (error.code === 3) {
            errText = 'Location request timed out. Please try again.';
          }
          if (typeof window !== 'undefined' && window.alert) {
            window.alert('📍 Location Notice: ' + errText);
          } else {
            Alert.alert('Location Notice', errText);
          }
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
      );
    }
  };

  // Initial load
  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Auto-refresh every 60 seconds
  useEffect(() => {
    const autoRefreshTimer = setInterval(() => {
      if (timeMode === 'NOW') {
        fetchDashboard('NOW', tomorrowTime);
      }
    }, 60000);
    return () => clearInterval(autoRefreshTimer);
  }, [fetchDashboard, timeMode, tomorrowTime]);

  // Auto-refresh whenever returning to Dashboard tab
  useFocusEffect(
    useCallback(() => {
      fetchDashboard(timeMode, tomorrowTime);
    }, [fetchDashboard, timeMode, tomorrowTime])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard(timeMode, tomorrowTime);
  };

  const handleTimeModeChange = (mode) => {
    setTimeMode(mode);
    setRefreshing(true);
    fetchDashboard(mode, tomorrowTime);
  };

  const handleTomorrowTimeChange = (tTime) => {
    setTomorrowTime(tTime);
    setRefreshing(true);
    fetchDashboard('TOMORROW', tTime);
  };

  if (loading && !dashboardData) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const myStatus = dashboardData?.my_status;
  const myOnCampus = myStatus?.on_campus_today !== false;

  const filteredFriends = (dashboardData?.free_friends || []).filter(friend => {
    const onCampus = friend.on_campus_today !== false;
    if (friendFilter === 'FREE') return onCampus && friend.is_free;
    if (friendFilter === 'IN_CLASS') return onCampus && !friend.is_free;
    if (friendFilter === 'OFF_CAMPUS') return !onCampus;
    return true;
  });

  return (
    <ScrollView 
      style={styles.container} 
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <View style={{ flex: 1, minWidth: 150 }}>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.userName}>{user?.full_name}</Text>
        </View>
        <View style={styles.headerRightGroup}>
          <View style={styles.studentBadge}>
            <Text style={styles.studentBadgeText}>ID: {user?.student_id}</Text>
          </View>
          <TouchableOpacity
            onPress={onRefresh}
            style={styles.refreshBtn}
            disabled={refreshing}
            accessibilityLabel="Refresh Dashboard"
          >
            {refreshing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.refreshBtnText}>🔄 Refresh</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Campus GPS Verification Bar */}
      <View style={styles.locationBar}>
        <View style={styles.locationInfo}>
          <Text style={styles.locationTitle}>
            📍 Campus Location: {locationLoading ? 'Updating...' : locationSharing ? (isAtCampus ? '🟢 At EUE Campus' : '🟠 Away from Campus') : '⚪ Off (Closed)'}
          </Text>
          <Text style={styles.locationDesc}>
            {locationSharing
              ? (isAtCampus
                  ? 'Verified at EUE campus (visible to friends).'
                  : 'Shared as away from EUE campus.')
              : 'GPS is closed. Friends cannot see your campus location.'}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.locationToggleBtn, locationSharing ? styles.locationToggleBtnActive : styles.locationToggleBtnInactive]}
          onPress={handleToggleLocation}
          disabled={locationLoading}
          accessibilityLabel="Toggle Campus Location"
        >
          {locationLoading ? (
            <ActivityIndicator size="small" color={locationSharing ? '#fff' : colors.primary} />
          ) : (
            <Text style={[styles.locationToggleText, locationSharing ? styles.locationToggleTextActive : styles.locationToggleTextInactive]}>
              {locationSharing ? '✕ Close / Turn Off' : '📍 Verify Location'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Invite Friends to EUE Banner */}
      <InviteFriendsBanner />

      {/* Quick-Toggle Pills: Now / Next Break / Tomorrow */}
      <View style={styles.timeSwitchContainer}>
        <View style={styles.timeSwitchRow}>
          <TouchableOpacity
            style={[styles.timePill, timeMode === 'NOW' && styles.timePillActive]}
            onPress={() => handleTimeModeChange('NOW')}
          >
            <Text style={[styles.timePillText, timeMode === 'NOW' && styles.timePillTextActive]}>
              🟢 Now
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.timePill, timeMode === 'NEXT_BREAK' && styles.timePillActive]}
            onPress={() => handleTimeModeChange('NEXT_BREAK')}
          >
            <Text style={[styles.timePillText, timeMode === 'NEXT_BREAK' && styles.timePillTextActive]}>
              ⏭️ Next Break (+90m)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.timePill, timeMode === 'TOMORROW' && styles.timePillActive]}
            onPress={() => handleTimeModeChange('TOMORROW')}
          >
            <Text style={[styles.timePillText, timeMode === 'TOMORROW' && styles.timePillTextActive]}>
              📅 Tomorrow ({tomorrowTime})
            </Text>
          </TouchableOpacity>
        </View>

        {timeMode === 'TOMORROW' && (
          <View style={styles.tomorrowTimeRow}>
            <Text style={styles.tomorrowTimeLabel}>Target Time:</Text>
            {['08:30', '10:00', '11:30', '13:30', '15:00', '16:30'].map((slot) => (
              <TouchableOpacity
                key={slot}
                style={[styles.subTimePill, tomorrowTime === slot && styles.subTimePillActive]}
                onPress={() => handleTomorrowTimeChange(slot)}
              >
                <Text style={[styles.subTimePillText, tomorrowTime === slot && styles.subTimePillTextActive]}>
                  {formatTime12h(slot + ':00')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Current User Status Banner */}
      <View style={[
        styles.statusBanner,
        !myOnCampus ? styles.offCampusBanner : myStatus?.in_class ? styles.inClassBanner : styles.freeBanner
      ]}>
        <View style={styles.statusBannerHeader}>
          <Text style={styles.statusBannerTitle}>
            {!myOnCampus
              ? (dashboardData?.my_schedule_today?.length === 0
                  ? (timeMode === 'TOMORROW' ? '🏠 Tomorrow Day Off — No Classes Scheduled' : '🏠 Day Off — You Have No Classes Today')
                  : (myStatus?.next_course
                      ? (timeMode === 'TOMORROW' ? `🏠 Not on Campus Yet Tomorrow (First class at ${formatTime12h(myStatus.next_course.start_time)})` : `🏠 Not on Campus Yet (First class at ${formatTime12h(myStatus.next_course.start_time)})`)
                      : (timeMode === 'TOMORROW' ? '🏠 Finished Classes for Tomorrow' : '🏠 Finished Classes for Today (Off Campus)')))
              : myStatus?.in_class
              ? (timeMode === 'TOMORROW' ? '🔴 Class Scheduled at Tomorrow Preview Time' : timeMode === 'NEXT_BREAK' ? '🔴 Class at Next Period' : '🔴 You are Currently in Class')
              : (timeMode === 'TOMORROW' ? '🟢 Free on Campus at Tomorrow Preview Time' : timeMode === 'NEXT_BREAK' ? '🟢 Free on Campus at Next Break' : '🟢 You are Free on Campus Right Now')}
          </Text>
          <Text style={styles.dayTimeText}>
            {dashboardData?.today_day} • {timeMode === 'NOW' ? `Cairo: ${liveClock}` : formatTime12h(dashboardData?.current_time)}
          </Text>
        </View>

        {!myOnCampus && (
          <Text style={styles.statusBannerDetail}>
            {dashboardData?.my_schedule_today?.length === 0
              ? `You have no scheduled classes on ${dashboardData?.today_day} (${timeMode === 'TOMORROW' ? "won't be coming to campus tomorrow" : "not coming to campus today"}).`
              : myStatus?.next_course
              ? `Your first class today begins at ${formatTime12h(myStatus.next_course.start_time)} (${myStatus.next_course.course_code}).`
              : `All your scheduled classes for ${dashboardData?.today_day} have ended.`}
          </Text>
        )}

        {myOnCampus && myStatus?.in_class && myStatus?.current_course && (
          <Text style={styles.statusBannerDetail}>
            {myStatus.current_course.course_code} - {myStatus.current_course.course_name} (until {formatTime12h(myStatus.current_course.end_time)})
          </Text>
        )}

        {myOnCampus && !myStatus?.in_class && myStatus?.next_course && (
          <Text style={styles.statusBannerDetail}>
            Next Class: {myStatus.next_course.course_code} at {formatTime12h(myStatus.next_course.start_time)}
          </Text>
        )}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {timeMode === 'TOMORROW' ? 'My Classes Tomorrow' : 'My Classes Today'} ({dashboardData?.today_day})
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Schedule')}>
          <Text style={styles.seeAllText}>Full Week →</Text>
        </TouchableOpacity>
      </View>

      {dashboardData?.my_schedule_today?.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            🏠 Day Off! You have no classes scheduled for {dashboardData?.today_day} ({timeMode === 'TOMORROW' ? "won't be on campus tomorrow" : "not coming to campus"}).
          </Text>
        </View>
      ) : (
        dashboardData?.my_schedule_today?.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))
      )}

      <View style={[styles.sectionHeader, { marginTop: spacing.lg }]}>
        <Text style={styles.sectionTitle}>Friends Campus Status</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Friends')}>
          <Text style={styles.seeAllText}>Manage ({dashboardData?.free_friends?.length || 0}) →</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsContainer}>
        {[
          { key: 'ALL', label: 'All Friends' },
          { key: 'FREE', label: '🟢 Free on Campus' },
          { key: 'IN_CLASS', label: '🔴 In Class' },
          { key: 'OFF_CAMPUS', label: '🏠 Off Campus / Left' },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[styles.chip, friendFilter === item.key && styles.activeChip]}
            onPress={() => setFriendFilter(item.key)}
          >
            <Text style={[styles.chipText, friendFilter === item.key && styles.activeChipText]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {filteredFriends.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            {friendFilter === 'ALL' 
              ? 'No friends connected yet. Search peers by Student ID in the Friends tab!' 
              : 'No friends match this filter right now.'}
          </Text>
        </View>
      ) : (
        filteredFriends.map((friend) => (
          <FriendCard
            key={friend.friend_id}
            friend={friend}
            onViewSchedule={(f) => navigation.navigate('FriendSchedule', { friendId: f.friend_id, friendName: f.full_name, studentId: f.student_id })}
            onMessage={(f) => navigation.navigate('Chat', { friendId: f.friend_id, friendName: f.full_name, studentId: f.student_id })}
          />
        ))
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.md,
    flexWrap: 'wrap',
    gap: 8,
  },
  welcomeText: { fontSize: 13, color: colors.textSecondary },
  userName: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  studentBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    minHeight: 36,
    justifyContent: 'center',
  },
  studentBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  refreshBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  locationBar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  locationInfo: {
    flex: 1,
    minWidth: 180,
  },
  locationTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  locationDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 15,
  },
  locationToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
  },
  locationToggleBtnActive: {
    backgroundColor: '#DC2626',
    borderColor: '#B91C1C',
  },
  locationToggleBtnInactive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  locationToggleText: {
    fontSize: 12,
    fontWeight: '800',
  },
  locationToggleTextActive: {
    color: '#FFFFFF',
  },
  locationToggleTextInactive: {
    color: '#1E40AF',
  },
  timeSwitchContainer: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.sm,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timeSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timePill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 3,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timePillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  timePillTextActive: {
    color: '#fff',
  },
  tomorrowTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexWrap: 'wrap',
  },
  tomorrowTimeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    marginRight: 6,
  },
  subTimePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: colors.inputBg,
    marginRight: 4,
    marginVertical: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subTimePillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  subTimePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  subTimePillTextActive: {
    color: '#fff',
  },
  statusBanner: {
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  freeBanner: { backgroundColor: colors.successLight, borderColor: colors.success, borderWidth: 1 },
  inClassBanner: { backgroundColor: colors.warningLight, borderColor: colors.warning, borderWidth: 1 },
  offCampusBanner: { backgroundColor: '#F1F5F9', borderColor: '#94A3B8', borderWidth: 1 },
  statusBannerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBannerTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  dayTimeText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  statusBannerDetail: { fontSize: 13, color: colors.textPrimary, marginTop: 4 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  seeAllText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  chipsContainer: { flexDirection: 'row', marginVertical: spacing.sm },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  activeChip: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  activeChipText: { color: '#fff' },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.lg,
    alignItems: 'center',
    marginVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
});
