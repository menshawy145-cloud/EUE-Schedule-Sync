import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Platform } from 'react-native';
import { colors, spacing } from '../styles/theme';

export const InviteFriendsBanner = ({ style }) => {
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (dismissed) return null;

  const appUrl = 'https://eue-psi.vercel.app';
  const inviteMessage = `Hey! Join me on the EUE Campus App (https://eue-psi.vercel.app). Make sure to upload your timetable (photo/PDF) and add me by Student ID so we can see when we're both free on campus! 📸👥`;

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(inviteMessage);
      } else if (typeof document !== 'undefined') {
        const textArea = document.createElement('textarea');
        textArea.value = inviteMessage;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Failed to copy to clipboard:', err);
    }
  };

  const handleWhatsApp = () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(inviteMessage)}`;
    if (typeof window !== 'undefined' && window.open) {
      window.open(waUrl, '_blank');
    } else {
      Linking.openURL(waUrl).catch((err) => console.warn('Could not open WhatsApp:', err));
    }
  };

  return (
    <View style={[styles.card, style]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>📣 Spread the Word at EUE!</Text>
        <TouchableOpacity
          onPress={() => setDismissed(true)}
          style={styles.closeBtn}
          accessibilityLabel="Dismiss invite banner"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.body}>
        The more EUE friends join, the easier it is to see who's free on campus. Share{' '}
        <Text style={styles.linkText} onPress={() => Linking.openURL(appUrl)}>
          {appUrl}
        </Text>{' '}
        with your classmates and group chats!
      </Text>

      <View style={styles.stepsBox}>
        <Text style={styles.stepsText}>
          💡 <Text style={styles.stepsBold}>Quick reminder:</Text> 📸 Upload your timetable (photo or PDF) in the <Text style={styles.stepsBold}>Schedule</Text> tab & 👥 Add friends by their 8-digit <Text style={styles.stepsBold}>Student ID</Text>!
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.copyBtn, copied && styles.copyBtnSuccess]}
          onPress={handleCopy}
          activeOpacity={0.8}
        >
          <Text style={[styles.copyBtnText, copied && styles.copyBtnTextSuccess]}>
            {copied ? '✓ Copied!' : '🔗 Copy Invite Link'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.waBtn}
          onPress={handleWhatsApp}
          activeOpacity={0.8}
        >
          <Text style={styles.waBtnText}>💬 Share on WhatsApp</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  closeBtn: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '700',
    lineHeight: 14,
  },
  body: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
    marginBottom: spacing.sm + 4,
  },
  linkText: {
    color: colors.primary,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  stepsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    marginBottom: spacing.sm + 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stepsText: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  stepsBold: {
    fontWeight: '700',
    color: colors.primary,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  copyBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBtnSuccess: {
    backgroundColor: '#10B981',
  },
  copyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  copyBtnTextSuccess: {
    color: '#FFFFFF',
  },
  waBtn: {
    backgroundColor: '#25D366',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
