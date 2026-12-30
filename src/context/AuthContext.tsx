import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { Session, User, AuthError } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/utils/format';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  initializing: boolean;
  isGuest: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ session: Session | null; user: User | null; error: AuthError | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
  continueAsGuest: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_ACCOUNT_REJECTION_MSG =
  'This account is authorized for the Admin Panel and cannot be used as a Passenger account.';

function createAuthError(name: string, message: string): AuthError {
  return { name, message } as AuthError;
}

/**
 * Checks public.admin_users for the authenticated user ID.
 * Returns true if an active admin row exists.
 */
async function checkIsActiveAdmin(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('id, is_active')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      return false;
    }
    return Boolean(data.is_active);
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  // Track which user IDs are already verified as non-admin to avoid duplicate queries
  // when signIn/signUp triggers onAuthStateChange.
  const verifiedAdminCheckRef = useRef<Map<string, boolean>>(new Map());

  const isActiveAdminCached = useCallback(async (userId: string): Promise<boolean> => {
    const cached = verifiedAdminCheckRef.current.get(userId);
    if (cached !== undefined) return cached;

    const result = await checkIsActiveAdmin(userId);
    verifiedAdminCheckRef.current.set(userId, result);
    return result;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setInitializing(false);
      return;
    }

    let cancelled = false;

    const restoreSession = async () => {
      try {
        const res = await supabase.auth.getSession();
        const existingSession = res?.data?.session ?? null;

        if (existingSession?.user) {
          const isActiveAdmin = await isActiveAdminCached(existingSession.user.id);
          if (isActiveAdmin) {
            await supabase.auth.signOut().catch(() => {});
            if (!cancelled) {
              setSession(null);
              setUser(null);
            }
            return;
          }
        }

        if (!cancelled) {
          setSession(existingSession);
          setUser(existingSession?.user ?? null);
        }
      } catch (err) {
        console.warn('Network or session restoration error:', err);
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    };

    restoreSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (cancelled) return;

      if (event === 'SIGNED_OUT' || !newSession?.user) {
        verifiedAdminCheckRef.current.clear();
        if (!cancelled) {
          setSession(null);
          setUser(null);
          setInitializing(false);
        }
        return;
      }

      const isActiveAdmin = await isActiveAdminCached(newSession.user.id);
      if (cancelled) return;

      if (isActiveAdmin) {
        await supabase.auth.signOut().catch(() => {});
        if (!cancelled) {
          setSession(null);
          setUser(null);
          setIsGuest(false);
          setInitializing(false);
        }
        return;
      }

      setSession(newSession);
      setUser(newSession.user);
      setIsGuest(false);
      setInitializing(false);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [isActiveAdminCached]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!isSupabaseConfigured) {
        return { error: createAuthError('ConfigError', 'Supabase is not configured.') };
      }

      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          return { error };
        }

        if (data.user) {
          const isActiveAdmin = await isActiveAdminCached(data.user.id);
          if (isActiveAdmin) {
            await supabase.auth.signOut().catch(() => {});
            setSession(null);
            setUser(null);
            return {
              error: createAuthError('Unauthorized', ADMIN_ACCOUNT_REJECTION_MSG),
            };
          }
        }

        return { error: null };
      } catch (err) {
        return { error: createAuthError('AuthError', getErrorMessage(err, 'Unable to sign in.')) };
      }
    },
    [isActiveAdminCached]
  );

  const signUp = useCallback(
    async (email: string, password: string, displayName?: string) => {
      if (!isSupabaseConfigured) {
        return {
          session: null,
          user: null,
          error: createAuthError('ConfigError', 'Supabase is not configured.'),
        };
      }

      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName,
            },
          },
        });

        if (error) {
          return { session: null, user: null, error };
        }

        if (data.user && data.session) {
          const isActiveAdmin = await isActiveAdminCached(data.user.id);
          if (isActiveAdmin) {
            await supabase.auth.signOut().catch(() => {});
            setSession(null);
            setUser(null);
            return {
              session: null,
              user: null,
              error: createAuthError('Unauthorized', ADMIN_ACCOUNT_REJECTION_MSG),
            };
          }

          // Only upsert profile when we have an authenticated session (RLS requires auth.uid() = id).
          // Otherwise, ProfileScreen lazily creates the profile on first sign-in.
          const { error: profileError } = await supabase.from('profiles').upsert({
            id: data.user.id,
            display_name: displayName || 'YatraTrack Passenger',
            updated_at: new Date().toISOString(),
          });

          if (profileError) {
            console.error('Error creating profile on signup:', profileError);
          }
        }

        return { session: data.session, user: data.user, error: null };
      } catch (err) {
        return {
          session: null,
          user: null,
          error: createAuthError('AuthError', getErrorMessage(err, 'Unable to create account.')),
        };
      }
    },
    [isActiveAdminCached]
  );

  const signOut = useCallback(async () => {
    try {
      verifiedAdminCheckRef.current.clear();
      setIsGuest(false);
      if (!isSupabaseConfigured) {
        setSession(null);
        setUser(null);
        return { error: null };
      }
      const { error } = await supabase.auth.signOut();
      return { error };
    } catch (err) {
      return { error: createAuthError('AuthError', getErrorMessage(err, 'Unable to sign out.')) };
    }
  }, []);

  const continueAsGuest = useCallback(() => {
    setIsGuest(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{ session, user, initializing, isGuest, signIn, signUp, signOut, continueAsGuest }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
