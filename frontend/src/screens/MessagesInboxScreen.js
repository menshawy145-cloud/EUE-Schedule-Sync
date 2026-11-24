import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../services/api';
import { colors } from '../styles/theme';

export const MessagesInboxScreen = ({ navigation }) => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const formatCairoTime = (isoString) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      const now = new Date();
      const isToday =
        date.toLocaleDateString('en-US', { timeZone: 'Africa/Cairo' }) ===
        now.toLocaleDateString('en-US', { timeZone: 'Africa/Cairo' });

      if (isToday) {
        return date.toLocaleTimeString('en-US', {
          timeZone: 'Africa/Cairo',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });
      }

      return date.toLocaleDateString('en-US', {
        timeZone: 'Africa/Cairo',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return '';
    }
  };

  const fetchConversations = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage('');

    try {
      const data = await api.messages.getConversations();
      setConversations(data || []);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to load conversations.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Fetch when screen gains focus
  useFocusEffect(
    useCallback(() => {
      fetchConversations(false);
    }, [fetchConversations])
  );

  const handleOpenChat = (item) => {
    // Optimistically clear unread badge locally
    setConversations((prev) =>
      prev.map((c) => (c.friend_id === item.friend_id ? { ...c, unread_count: 0 } : c))
    );
    api.messages.markRead(item.friend_id).catch(() => {});
    navigation.navigate('Chat', {
      friendId: item.friend_id,
      friendName: item.friend_name,
      studentId: item.student_id,
    });
  };

  const renderItem = ({ item }) => {
    const hasUnread = item.unread_count > 0;
    const timeFormatted = formatCairoTime(item.last_message_at);

    return (
      <TouchableOpacity
        style={[styles.convoCard, hasUnread && styles.convoCardUnread]}
        onPress={() => handleOpenChat(item)}
        activeOpacity={0.7}
        accessibilityLabel={`Chat with ${item.friend_name}`}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(item.friend_name || 'U').charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.convoContent}>
          <View style={styles.convoHeader}>
            <Text style={styles.friendName} numberOfLines={1}>
              {item.friend_name}
            </Text>
            {timeFormatted ? (
              <Text style={[styles.timeText, hasUnread && styles.timeTextUnread]}>
                {timeFormatted}
              </Text>
            ) : null}
          </View>

          <View style={styles.subHeader}>
            <Text style={styles.studentIdBadge}>#{item.student_id}</Text>
            <View style={styles.encryptedTag}>
              <Text style={styles.encryptedTagText}>🔒 Encrypted Chat</Text>
            </View>
          </View>

          <View style={styles.convoFooter}>
            <Text style={styles.lastMessagePreview} numberOfLines={1}>
              {item.last_message_at
                ? hasUnread
                  ? `${item.unread_count} new message${item.unread_count > 1 ? 's' : ''}`
                  : 'Encrypted message'
                : 'No messages yet — tap to say hello 👋'}
            </Text>
            {hasUnread && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>
                  {item.unread_count > 99 ? '99+' : item.unread_count}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Top Header Bar */}
        <View style={styles.headerBar}>
          <View>
            <Text style={styles.screenTitle}>Direct Messages</Text>
            <Text style={styles.screenSubtitle}>🔒 Private & Encrypted with Accepted Friends</Text>
          </View>
          <TouchableOpacity
            style={styles.refreshBtn}
            onPress={() => fetchConversations(true)}
            disabled={refreshing || loading}
            accessibilityLabel="Refresh messages"
          >
            <Text style={styles.refreshBtnText}>🔄 Refresh</Text>
          </TouchableOpacity>
        </View>

        {loading && !refreshing ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading messages...</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.centerContainer}>
            <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => fetchConversations(false)}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={conversations}
            keyExtractor={(item) => String(item.friend_id)}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchConversations(true)}
                tintColor={colors.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>💬</Text>
                <Text style={styles.emptyTitle}>No Conversations Yet</Text>
                <Text style={styles.emptySubtitle}>
                  You can chat directly with your accepted friends. Head over to the Friends tab to connect with classmates!
                </Text>
                <TouchableOpacity
                  style={styles.goToFriendsBtn}
                  onPress={() => navigation.navigate('Friends')}
                >
                  <Text style={styles.goToFriendsBtnText}>👥 Find Classmates</Text>
                </TouchableOpacity>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  screenSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  refreshBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  refreshBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  convoCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  convoCardUnread: {
    borderColor: '#BAE6FD',
    backgroundColor: '#F0F9FF',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  convoContent: {
    flex: 1,
  },
  convoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    marginRight: 8,
  },
  timeText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  timeTextUnread: {
    color: colors.primary,
    fontWeight: '700',
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  studentIdBadge: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  encryptedTag: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  encryptedTagText: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '600',
  },
  convoFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessagePreview: {
    fontSize: 13,
    color: '#64748B',
    flex: 1,
    marginRight: 8,
  },
  unreadBadge: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748B',
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  goToFriendsBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  goToFriendsBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
