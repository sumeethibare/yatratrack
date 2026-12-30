import { supabase } from '@/lib/supabase';
import type { PassengerProfile } from '@/types';

/**
 * Fetch the authenticated user's passenger profile, lazily creating it if missing.
 */
export async function fetchOrCreateProfile(
  userId: string,
  fallbackDisplayName?: string | null
): Promise<PassengerProfile> {
  const { data, error: fetchError, status } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (fetchError && status !== 406) {
    throw new Error(fetchError.message || "Couldn't load profile details.");
  }

  if (data) {
    return data;
  }

  const newProfile = {
    id: userId,
    display_name: fallbackDisplayName?.trim() || 'YatraTrack Passenger',
    updated_at: new Date().toISOString(),
  };

  const { data: insertedData, error: insertError } = await supabase
    .from('profiles')
    .insert(newProfile)
    .select()
    .single();

  if (insertError) {
    throw new Error(insertError.message || "Couldn't initialize profile.");
  }

  return insertedData;
}

/**
 * Update the authenticated user's display name.
 */
export async function updateProfileDisplayName(
  userId: string,
  displayName: string
): Promise<PassengerProfile> {
  const trimmed = displayName.trim();
  if (!trimmed) {
    throw new Error('Display name cannot be empty.');
  }
  if (trimmed.length > 100) {
    throw new Error('Display name is too long (max 100 characters).');
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      display_name: trimmed,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || "Couldn't update display name.");
  }

  return data;
}
