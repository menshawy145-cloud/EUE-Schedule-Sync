import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { colors, spacing } from '../styles/theme';

const UNIVERSITIES = [
  { id: 'uol', name: 'UoL', domain: 'uol.eue.edu.eg' },
  { id: 'uclan', name: 'UCLan', domain: 'uclan.eue.edu.eg' },
  { id: 'uel', name: 'UEL', domain: 'uel.eue.edu.eg' },
];

export const RegisterScreen = ({ navigation }) => {
  const { signup } = useContext(AuthContext);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [selectedUni, setSelectedUni] = useState(UNIVERSITIES[0]);
  const [emailInput, setEmailInput] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showRegisterConfirmPassword, setShowRegisterConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const buildValidatedEmail = () => {
    const rawEmail = emailInput.trim().toLowerCase();
    return rawEmail.includes('@') ? rawEmail : `${rawEmail}@${selectedUni.domain}`;
  };

  const validateFormFields = () => {
    const trimmedName = fullName.trim();
    const trimmedId = studentId.trim();
    const rawEmail = emailInput.trim().toLowerCase();

    if (!trimmedName || !trimmedId || !rawEmail || !password || !confirmPassword) {
      setErrorMessage('Please fill in all fields.');
      return false;
    }

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setErrorMessage('Full name must be between 2 and 80 characters.');
      return false;
    }

    if (!/^\d{8}$/.test(trimmedId)) {
      setErrorMessage('Student ID must be an exact 8-digit number (e.g. 26102546).');
      return false;
    }

    const fullEmail = buildValidatedEmail();
    const validDomains = ['uol.eue.edu.eg', 'uclan.eue.edu.eg', 'uel.eue.edu.eg'];
    const emailParts = fullEmail.split('@');
    if (emailParts.length !== 2 || !validDomains.includes(emailParts[1])) {
      setErrorMessage('Email must belong to an EUE partner university (@uol.eue.edu.eg, @uclan.eue.edu.eg, or @uel.eue.edu.eg).');
      return false;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return false;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return false;
    }

    return true;
  };

  const handleCreateAccount = async () => {
    setErrorMessage('');
    if (!validateFormFields()) return;

    const fullEmail = buildValidatedEmail();
    try {
      setLoading(true);
      await signup(
        fullEmail,
        studentId.trim(),
        fullName.trim(),
        password
      );
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed. Please check your information.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.title}>EUE</Text>
          <Text style={styles.subtitle}>European Universities in Egypt • Student Registration</Text>
        </View>

        <View style={styles.formCard}>
          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Select Your EUE University</Text>
          <View style={styles.uniPillsRow}>
            {UNIVERSITIES.map((uni) => (
              <TouchableOpacity
                key={uni.id}
                style={[styles.uniPill, selectedUni.id === uni.id && styles.activeUniPill]}
                onPress={() => setSelectedUni(uni)}
              >
                <Text style={[styles.uniPillText, selectedUni.id === uni.id && styles.activeUniPillText]}>
                  {uni.name} (@{uni.domain.split('.')[0]})
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Mohamed Elmenshawy"
            placeholderTextColor={colors.textSecondary}
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
          />

          <Text style={styles.label}>Student ID (Exact 8 Digits)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 26102546"
            placeholderTextColor={colors.textSecondary}
            value={studentId}
            onChangeText={setStudentId}
            keyboardType="numeric"
            maxLength={8}
          />

          <Text style={styles.label}>University Email</Text>
          <View style={styles.emailInputRow}>
            <TextInput
              style={[styles.input, styles.emailInputPart]}
              placeholder="username"
              placeholderTextColor={colors.textSecondary}
              value={emailInput}
              onChangeText={setEmailInput}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            {!emailInput.includes('@') && (
              <View style={styles.domainBadge}>
                <Text style={styles.domainBadgeText}>@{selectedUni.domain}</Text>
              </View>
            )}
          </View>

          <Text style={styles.label}>Password (minimum 6 characters)</Text>
          <View style={styles.passwordInputContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="••••••••"
              placeholderTextColor={colors.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showRegisterPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={styles.passwordToggleBtn}
              onPress={() => setShowRegisterPassword((prev) => !prev)}
              accessibilityLabel={showRegisterPassword ? 'Hide password' : 'Show password'}
            >
              <Text style={styles.passwordToggleText}>{showRegisterPassword ? '🙈 Hide' : '👁 Show'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Confirm Password</Text>
          <View style={styles.passwordInputContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="••••••••"
              placeholderTextColor={colors.textSecondary}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showRegisterConfirmPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={styles.passwordToggleBtn}
              onPress={() => setShowRegisterConfirmPassword((prev) => !prev)}
              accessibilityLabel={showRegisterConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
            >
              <Text style={styles.passwordToggleText}>{showRegisterConfirmPassword ? '🙈 Hide' : '👁 Show'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.createAccountBtn} onPress={handleCreateAccount} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.createAccountBtnText}>🚀 Create Account</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.switchAuth}>
            <Text style={styles.switchText}>
              Already registered? <Text style={styles.switchHighlight}>Log In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  header: { alignItems: 'center', marginBottom: spacing.md },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', textAlign: 'center' },
  subtitle: { fontSize: 13, color: '#A0AEC0', textAlign: 'center', marginTop: 4 },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: spacing.md,
  },
  errorText: { color: '#B91C1C', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  uniPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.sm,
  },
  uniPill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#EDF2F7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  activeUniPill: {
    backgroundColor: '#EBF8FF',
    borderColor: colors.accent,
  },
  uniPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4A5568',
  },
  activeUniPillText: {
    color: colors.accent,
    fontWeight: '800',
  },
  input: {
    backgroundColor: '#F7FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    minHeight: 44,
  },
  emailInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  emailInputPart: {
    flex: 1,
    minWidth: 160,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  domainBadge: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderLeftWidth: 0,
    minHeight: 44,
    justifyContent: 'center',
  },
  domainBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4A5568',
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    minHeight: 44,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
  },
  passwordToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 42,
  },
  passwordToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent,
  },
  createAccountBtn: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    minHeight: 46,
  },
  createAccountBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  switchAuth: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  switchText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  switchHighlight: {
    color: colors.accent,
    fontWeight: '700',
  },
});
