import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { colors, spacing } from '../styles/theme';
import {
  buildOutlookComposeUrl,
  buildCopyText,
  isValidVerificationCode,
  DEFAULT_TARGET_EMAIL,
} from '../utils/outlookCompose';

/**
 * Shared Reverse Verification Component
 * Used by both RegisterScreen.js and the Forgot Password modal in LoginScreen.js.
 * 
 * @param {Object} props
 * @param {string} props.code - 6-digit verification code
 * @param {string} [props.targetEmail] - Target email address (eueschedulesync@gmail.com)
 * @param {string} props.subject - Email subject
 * @param {string} props.body - Email body
 * @param {string} [props.mailtoUrl] - Secondary mailto URL fallback
 * @param {Function} props.onVerify - Function called to perform reverse verification
 * @param {boolean} [props.loading] - Whether verification request is in flight
 * @param {string} [props.actionLabel] - Primary verification submit button label
 * @param {string} [props.errorMessage] - Error message to display if verification failed
 */
export const ReverseVerificationActions = ({
  code,
  targetEmail = DEFAULT_TARGET_EMAIL,
  subject,
  body,
  mailtoUrl,
  onVerify,
  loading = false,
  actionLabel = "📨 I've sent it — Complete Verification",
  errorMessage = '',
}) => {
  const [copyFeedback, setCopyFeedback] = useState('');
  const [hasOpenedCompose, setHasOpenedCompose] = useState(false);
  const [verifyCooldown, setVerifyCooldown] = useState(0);
  const cooldownTimerRef = useRef(null);

  const codeValid = isValidVerificationCode(code);
  const outlookUrl = codeValid
    ? buildOutlookComposeUrl({ to: targetEmail, subject, body, code })
    : null;

  // Cleanup cooldown timer on unmount
  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
    };
  }, []);

  const handleOpenOutlook = () => {
    if (!outlookUrl) return;
    setHasOpenedCompose(true);

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(outlookUrl, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(outlookUrl).catch(() => {
        if (mailtoUrl) Linking.openURL(mailtoUrl);
      });
    }
  };

  const handleOpenMailApp = () => {
    setHasOpenedCompose(true);
    if (mailtoUrl) {
      Linking.openURL(mailtoUrl).catch(() => {});
    }
  };

  const handleOpenEueApp = () => {
    Linking.openURL('eue://login').catch(() => {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.href = '/';
      }
    });
  };

  const handleVerifyPress = async () => {
    if (loading || verifyCooldown > 0) return;
    if (typeof onVerify === 'function') {
      setVerifyCooldown(10);
      let count = 10;
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
      cooldownTimerRef.current = setInterval(() => {
        count -= 1;
        setVerifyCooldown(Math.max(0, count));
        if (count <= 0) clearInterval(cooldownTimerRef.current);
      }, 1000);
      await onVerify();
    }
  };

  const handleCopy = async () => {
    const textToCopy = buildCopyText({ to: targetEmail, subject, body, code });
    let copied = false;

    // 1. Try standard modern navigator.clipboard
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        copied = true;
      }
    } catch {
      // In-app browsers / restricted security context
    }

    // 2. Fallback to execCommand('copy') for in-app browsers
    if (!copied && Platform.OS === 'web' && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopyFeedback('✓ Copied to clipboard!');
    } else {
      setCopyFeedback('Please select and copy the text below.');
    }
    setTimeout(() => setCopyFeedback(''), 3000);
  };

  const handleOpenMailto = () => {
    if (mailtoUrl) {
      Linking.openURL(mailtoUrl).catch(() => {});
    }
  };

  if (!codeValid) {
    return (
      <View style={styles.container}>
        <Text style={styles.warningText}>
          A 6-digit verification code is required to enable Outlook reverse verification.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Send an email from your university Outlook to verify instantly:
      </Text>

      {/* Button Row / Action Stack */}
      <View style={styles.actionsStack}>
        {/* Primary Outlook Web Compose Button */}
        <TouchableOpacity
          style={styles.primaryOutlookBtn}
          onPress={handleOpenOutlook}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Open Outlook Web in a new tab with the email already filled in"
        >
          <Text style={styles.primaryOutlookBtnText}>
            🌐 Open Outlook on Web
          </Text>
        </TouchableOpacity>

        {/* Open in Outlook Mobile / Native Mail App */}
        {mailtoUrl ? (
          <TouchableOpacity
            style={styles.openMailAppBtn}
            onPress={handleOpenMailApp}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open native Outlook app or default email app"
          >
            <Text style={styles.openMailAppBtnText}>
              📱 Open in Outlook / Mail App
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* Copy Email & Code Button */}
        <TouchableOpacity
          style={styles.copyBtn}
          onPress={handleCopy}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Copy target email address and verification code to clipboard"
        >
          <Text style={styles.copyBtnText}>📋 Copy Email & Code</Text>
        </TouchableOpacity>

        {/* Quick Open EUE App Button for Mobile Users */}
        <TouchableOpacity
          style={styles.openEueAppBtn}
          onPress={handleOpenEueApp}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Open the installed EUE app"
        >
          <Text style={styles.openEueAppBtnText}>🚀 Open in EUE App</Text>
        </TouchableOpacity>
      </View>

      {/* Visible screen-reader announcement for copy confirmation */}
      {copyFeedback ? (
        <View
          style={styles.copyFeedbackBanner}
          accessibilityLiveRegion="polite"
          {...(Platform.OS === 'web' ? { 'aria-live': 'polite' } : {})}
        >
          <Text style={styles.copyFeedbackText}>{copyFeedback}</Text>
        </View>
      ) : null}

      {/* Selectable Details Card (Always displayed so students can copy by hand) */}
      <View style={styles.detailsCard}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>To:</Text>
          <Text style={styles.detailValue} selectable={true}>
            {targetEmail}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Subject:</Text>
          <Text style={styles.detailValue} selectable={true}>
            {subject}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Code:</Text>
          <Text style={[styles.detailValue, styles.codeHighlight]} selectable={true}>
            {code}
          </Text>
        </View>

        <View style={[styles.detailRow, { alignItems: 'flex-start' }]}>
          <Text style={styles.detailLabel}>Body:</Text>
          <Text style={[styles.detailValue, styles.bodyValue]} selectable={true}>
            {body}
          </Text>
        </View>
      </View>

      {/* Status Guide & Verification Trigger */}
      {hasOpenedCompose && (
        <View style={styles.statusBox}>
          <Text style={styles.statusBoxText}>
            ℹ️ <Text style={{ fontWeight: '700' }}>Step 1:</Text> Send the email from your exact university Outlook address.
          </Text>
          <Text style={[styles.statusBoxText, { marginTop: 4 }]}>
            ℹ️ <Text style={{ fontWeight: '700' }}>Step 2:</Text> University outbound routing takes 15–30 seconds. Return here (or open the EUE App) and tap below:
          </Text>
        </View>
      )}

      {errorMessage ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>⚠️ {errorMessage}</Text>
        </View>
      ) : null}

      {/* Verification Submit Button */}
      <TouchableOpacity
        style={[styles.verifySubmitBtn, (loading || verifyCooldown > 0) && styles.btnDisabled]}
        onPress={handleVerifyPress}
        disabled={loading || verifyCooldown > 0}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={actionLabel}
      >
        {loading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : verifyCooldown > 0 ? (
          <Text style={styles.verifySubmitBtnText}>⏳ Please wait {verifyCooldown}s before checking again...</Text>
        ) : (
          <Text style={styles.verifySubmitBtnText}>{actionLabel}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: spacing.md,
    marginVertical: spacing.sm,
    width: '100%',
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: spacing.sm,
    lineHeight: 18,
  },
  actionsStack: {
    gap: 8,
    marginBottom: spacing.xs,
  },
  primaryOutlookBtn: {
    backgroundColor: '#0078D4', // Microsoft Outlook Blue
    borderRadius: 8,
    minHeight: 46,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0078D4',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  primaryOutlookBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  copyBtn: {
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBtnText: {
    color: '#1E293B',
    fontSize: 15,
    fontWeight: '600',
  },
  openMailAppBtn: {
    backgroundColor: '#0284C7',
    borderRadius: 8,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openMailAppBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  openEueAppBtn: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
    borderWidth: 1,
    borderRadius: 8,
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openEueAppBtnText: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '600',
  },
  copyFeedbackBanner: {
    backgroundColor: '#DCFCE7',
    borderColor: '#22C55E',
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginTop: 4,
    marginBottom: 6,
    alignItems: 'center',
  },
  copyFeedbackText: {
    color: '#15803D',
    fontSize: 13,
    fontWeight: '600',
  },
  secondaryMailtoLink: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 2,
    marginBottom: 4,
  },
  secondaryMailtoText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: spacing.sm,
    marginVertical: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    marginVertical: 3,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  detailLabel: {
    width: 65,
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  detailValue: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '600',
  },
  codeHighlight: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0078D4',
  },
  bodyValue: {
    lineHeight: 18,
  },
  statusBox: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  statusBoxText: {
    color: '#1E40AF',
    fontSize: 13,
    lineHeight: 17,
  },
  pollText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 6,
    padding: 8,
    marginVertical: spacing.xs,
  },
  errorBannerText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '600',
  },
  verifySubmitBtn: {
    backgroundColor: '#10B981', // Emerald green
    borderRadius: 8,
    minHeight: 46,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  verifySubmitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  warningText: {
    color: '#94A3B8',
    fontSize: 13,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
