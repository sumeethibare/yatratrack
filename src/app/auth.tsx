import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors, MaxContentWidth } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/utils/format';

export default function AuthScreen() {
  const { signIn, signUp, continueAsGuest } = useAuth();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleAuth = async () => {
    setAuthError(null);
    const trimmedEmail = email.trim();
    const trimmedDisplayName = displayName.trim();

    if (!trimmedEmail) {
      setAuthError('Email is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setAuthError('Password is required.');
      return;
    }
    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    if (isSignUp) {
      if (!trimmedDisplayName) {
        setAuthError('Display name is required.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    try {
      setAuthLoading(true);
      if (isSignUp) {
        const { session: signUpSession, error } = await signUp(
          trimmedEmail,
          password,
          trimmedDisplayName
        );
        if (error) {
          setAuthError(error.message);
        } else if (!signUpSession) {
          setNeedsConfirmation(true);
        }
      } else {
        const { error } = await signIn(trimmedEmail, password);
        if (error) {
          setAuthError(error.message);
        }
      }
    } catch (err) {
      setAuthError(getErrorMessage(err, 'An authentication error occurred.'));
    } finally {
      setAuthLoading(false);
    }
  };

  if (needsConfirmation) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={styles.centerState}>
          <Ionicons
            name="mail-open-outline"
            size={64}
            color={colors.primary}
            style={styles.stateIcon}
          />
          <ThemedText type="title" style={[styles.stateTitle, { color: colors.text }]}>
            Verify your email
          </ThemedText>
          <ThemedText
            style={[styles.stateText, { color: colors.secondaryText, marginBottom: 24 }]}
          >
            Check your email to confirm your account, then sign in.
          </ThemedText>
          <Pressable
            onPress={() => {
              setNeedsConfirmation(false);
              setIsSignUp(false);
              setPassword('');
              setConfirmPassword('');
            }}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: colors.primary },
              pressed && styles.buttonPressed,
            ]}
          >
            <ThemedText style={styles.buttonText}>Back to Sign In</ThemedText>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.authScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandingHeader}>
            <View style={[styles.logoCircle, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="bus" size={40} color={colors.primary} />
            </View>
            <ThemedText type="title" style={[styles.brandTitle, { color: colors.text }]}>
              YatraTrack
            </ThemedText>
            <ThemedText style={[styles.brandSubtitle, { color: colors.secondaryText }]}>
              Track live buses, explore routes, and save your daily commute.
            </ThemedText>
          </View>

          <View
            style={[
              styles.authCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <ThemedText type="subtitle" style={[styles.formTitle, { color: colors.text }]}>
              {isSignUp ? 'Create Account' : 'Sign In'}
            </ThemedText>

            {isSignUp && (
              <View style={styles.formGroup}>
                <ThemedText style={[styles.fieldLabel, { color: colors.secondaryText }]}>
                  Display Name
                </ThemedText>
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  style={[
                    styles.authInput,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                  placeholder="Your name"
                  placeholderTextColor={colors.secondaryText}
                  autoCapitalize="words"
                  editable={!authLoading}
                />
              </View>
            )}

            <View style={styles.formGroup}>
              <ThemedText style={[styles.fieldLabel, { color: colors.secondaryText }]}>
                Email Address
              </ThemedText>
              <TextInput
                value={email}
                onChangeText={setEmail}
                style={[
                  styles.authInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.background,
                  },
                ]}
                placeholder="email@address.com"
                placeholderTextColor={colors.secondaryText}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!authLoading}
              />
            </View>

            <View style={styles.formGroup}>
              <ThemedText style={[styles.fieldLabel, { color: colors.secondaryText }]}>
                Password
              </ThemedText>
              <View
                style={[
                  styles.passwordWrapper,
                  { borderColor: colors.border, backgroundColor: colors.background },
                ]}
              >
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  style={[styles.passwordInput, { color: colors.text }]}
                  placeholder="Min. 6 characters"
                  placeholderTextColor={colors.secondaryText}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!authLoading}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeButton}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.secondaryText}
                  />
                </Pressable>
              </View>
            </View>

            {isSignUp && (
              <View style={styles.formGroup}>
                <ThemedText style={[styles.fieldLabel, { color: colors.secondaryText }]}>
                  Confirm Password
                </ThemedText>
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  style={[
                    styles.authInput,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                  placeholder="Repeat password"
                  placeholderTextColor={colors.secondaryText}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!authLoading}
                />
              </View>
            )}

            {authError && (
              <View
                style={[
                  styles.errorBanner,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder },
                ]}
              >
                <Ionicons name="alert-circle-outline" size={16} color={colors.dangerText} />
                <ThemedText style={[styles.errorText, { color: colors.dangerText }]}>
                  {authError}
                </ThemedText>
              </View>
            )}

            <Pressable
              onPress={() => void handleAuth()}
              disabled={authLoading}
              style={({ pressed }) => [
                styles.authSubmitButton,
                { backgroundColor: colors.primary },
                pressed && styles.buttonPressed,
                authLoading && styles.buttonDisabled,
              ]}
            >
              {authLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <ThemedText style={styles.buttonText}>
                  {isSignUp ? 'Create Account' : 'Sign In'}
                </ThemedText>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                setIsSignUp((prev) => !prev);
                setAuthError(null);
              }}
              disabled={authLoading}
              style={styles.toggleModePressable}
            >
              <ThemedText style={[styles.toggleModeText, { color: colors.primary }]}>
                {isSignUp
                  ? 'Already have an account? Sign In'
                  : "Don't have an account? Register"}
              </ThemedText>
            </Pressable>
          </View>

          <Pressable
            onPress={continueAsGuest}
            disabled={authLoading}
            style={({ pressed }) => [
              styles.guestButton,
              { borderColor: colors.border },
              pressed && styles.buttonPressed,
            ]}
          >
            <Ionicons
              name="compass-outline"
              size={20}
              color={colors.secondaryText}
              style={{ marginRight: 8 }}
            />
            <ThemedText style={[styles.guestButtonText, { color: colors.secondaryText }]}>
              Continue as Guest
            </ThemedText>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  stateIcon: {
    marginBottom: 16,
  },
  stateTitle: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  stateText: {
    fontSize: 15,
    textAlign: 'center',
  },
  authScroll: {
    paddingBottom: 40,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  brandingHeader: {
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingTop: 40,
    paddingBottom: 24,
  },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  brandSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  authCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  formGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  authInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
  },
  passwordInput: {
    flex: 1,
    padding: 12,
    fontSize: 15,
  },
  eyeButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  authSubmitButton: {
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  toggleModePressable: {
    marginTop: 16,
    alignItems: 'center',
  },
  toggleModeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  primaryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  guestButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
