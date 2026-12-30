import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import { LoadingState, StatusState } from '@/components/StatusState';
import { fetchOrCreateProfile, updateProfileDisplayName } from '@/services/profileService';
import type { PassengerProfile } from '@/types';
import { getErrorMessage } from '@/utils/format';

export default function ProfileScreen() {
  const { user, isGuest, signOut } = useAuth();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const [profile, setProfile] = useState<PassengerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const loadProfile = useCallback(async () => {
    if (!user) return;

    setProfileLoading(true);
    setProfileError(null);
    try {
      const fallbackName =
        typeof user.user_metadata?.display_name === 'string'
          ? user.user_metadata.display_name
          : null;
      const data = await fetchOrCreateProfile(user.id, fallbackName);
      if (mountedRef.current) {
        setProfile(data);
      }
    } catch (err) {
      if (mountedRef.current) {
        setProfileError(getErrorMessage(err, "Couldn't load profile details."));
      }
    } finally {
      if (mountedRef.current) {
        setProfileLoading(false);
      }
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void loadProfile();
    } else {
      setProfile(null);
      setIsEditing(false);
      setEditDisplayName('');
    }
  }, [user, loadProfile]);

  const handleUpdateProfile = async () => {
    if (!user || !profile) return;

    try {
      setSaveLoading(true);
      setSaveError(null);
      setSaveSuccess(false);

      const updated = await updateProfileDisplayName(user.id, editDisplayName);
      if (!mountedRef.current) return;

      setProfile(updated);
      setIsEditing(false);
      setSaveSuccess(true);

      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      successTimerRef.current = setTimeout(() => {
        if (mountedRef.current) {
          setSaveSuccess(false);
        }
      }, 3000);
    } catch (err) {
      if (mountedRef.current) {
        setSaveError(getErrorMessage(err, "Couldn't update display name."));
      }
    } finally {
      if (mountedRef.current) {
        setSaveLoading(false);
      }
    }
  };

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      console.error('Error signing out:', error.message);
    }
  };

  const getInitials = (name: string | null) => {
    if (!name) return 'YT';
    const initials = name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
    return initials || 'YT';
  };

  if (isGuest || !user) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Profile
          </ThemedText>
        </View>
        <StatusState
          icon="person-circle-outline"
          iconColor={colors.primary}
          title="You're browsing as a guest"
          message="Sign in to manage your passenger profile and save your favorite routes and stops."
          actionLabel="Sign In"
          onAction={() => void handleSignOut()}
        />
      </SafeAreaView>
    );
  }

  if (profileLoading) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Profile
          </ThemedText>
        </View>
        <LoadingState message="Loading profile data..." />
      </SafeAreaView>
    );
  }

  if (profileError) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Profile
          </ThemedText>
        </View>
        <StatusState
          icon="alert-circle-outline"
          iconColor={colors.danger}
          title="Unable to load profile"
          message={profileError}
          actionLabel="Try again"
          onAction={() => void loadProfile()}
        />
      </SafeAreaView>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.inner}>
          <View style={styles.header}>
            <ThemedText type="title" style={{ color: colors.text }}>
              Profile
            </ThemedText>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View
              style={[
                styles.profileCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                <ThemedText style={styles.avatarText}>
                  {getInitials(profile.display_name)}
                </ThemedText>
              </View>

              <View style={styles.summaryDetails}>
                <ThemedText style={[styles.displayName, { color: colors.text }]}>
                  {profile.display_name || 'YatraTrack Passenger'}
                </ThemedText>
                <ThemedText style={[styles.emailText, { color: colors.secondaryText }]}>
                  {user.email}
                </ThemedText>
                <View
                  style={[
                    styles.passengerTag,
                    { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                  ]}
                >
                  <ThemedText style={[styles.passengerTagText, { color: colors.primary }]}>
                    Passenger Account
                  </ThemedText>
                </View>
              </View>
            </View>

            {saveSuccess && (
              <View
                style={[
                  styles.successBanner,
                  { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
                ]}
              >
                <Ionicons name="checkmark-circle" size={20} color={colors.successText} />
                <ThemedText style={[styles.successText, { color: colors.successText }]}>
                  Profile updated successfully!
                </ThemedText>
              </View>
            )}

            {isEditing ? (
              <View
                style={[
                  styles.editCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <ThemedText style={[styles.inputLabel, { color: colors.secondaryText }]}>
                  Edit Display Name
                </ThemedText>
                <TextInput
                  value={editDisplayName}
                  onChangeText={setEditDisplayName}
                  style={[
                    styles.inputField,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                  placeholder="Enter display name"
                  placeholderTextColor={colors.secondaryText}
                  autoCapitalize="words"
                  maxLength={100}
                  editable={!saveLoading}
                />

                {saveError && (
                  <ThemedText style={[styles.errorText, { color: colors.danger }]}>
                    {saveError}
                  </ThemedText>
                )}

                <View style={styles.actionButtonsRow}>
                  <Pressable
                    onPress={() => {
                      setIsEditing(false);
                      setSaveError(null);
                    }}
                    disabled={saveLoading}
                    style={({ pressed }) => [
                      styles.cancelButton,
                      { borderColor: colors.border },
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <ThemedText style={[styles.cancelButtonText, { color: colors.text }]}>
                      Cancel
                    </ThemedText>
                  </Pressable>

                  <Pressable
                    onPress={() => void handleUpdateProfile()}
                    disabled={saveLoading}
                    style={({ pressed }) => [
                      styles.saveButton,
                      { backgroundColor: colors.primary },
                      pressed && styles.buttonPressed,
                      saveLoading && styles.buttonDisabled,
                    ]}
                  >
                    {saveLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <ThemedText style={styles.buttonText}>Save Changes</ThemedText>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.menuContainer}>
                <Pressable
                  onPress={() => {
                    setEditDisplayName(profile.display_name || '');
                    setIsEditing(true);
                    setSaveError(null);
                  }}
                  style={({ pressed }) => [
                    styles.menuItem,
                    { borderColor: colors.border, backgroundColor: colors.card },
                    pressed && styles.menuItemPressed,
                  ]}
                >
                  <Ionicons name="create-outline" size={22} color={colors.primary} />
                  <ThemedText style={[styles.menuItemText, { color: colors.text }]}>
                    Edit Profile Name
                  </ThemedText>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.secondaryText}
                    style={{ marginLeft: 'auto' }}
                  />
                </Pressable>

                <Pressable
                  onPress={() => void handleSignOut()}
                  style={({ pressed }) => [
                    styles.menuItem,
                    { borderColor: colors.border, backgroundColor: colors.card, marginTop: 12 },
                    pressed && styles.menuItemPressed,
                  ]}
                >
                  <Ionicons name="log-out-outline" size={22} color={colors.danger} />
                  <ThemedText style={[styles.menuItemText, { color: colors.danger }]}>
                    Sign Out
                  </ThemedText>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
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
  inner: {
    flex: 1,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  summaryDetails: {
    flex: 1,
    marginLeft: 16,
  },
  displayName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  emailText: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
  },
  passengerTag: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  passengerTagText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    marginHorizontal: 20,
    padding: 12,
    marginBottom: 16,
  },
  successText: {
    fontSize: 13,
    fontWeight: '600',
  },
  editCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  inputField: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 16,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelButton: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 124,
  },
  menuContainer: {
    marginHorizontal: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  menuItemPressed: {
    opacity: 0.85,
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 16,
    lineHeight: 18,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
