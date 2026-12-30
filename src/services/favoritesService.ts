import { supabase } from '@/lib/supabase';

export interface SavedRouteItem {
  id: string;
  routeCode: string;
  routeName: string;
  source: string;
  destination: string;
}

export interface SavedStopItem {
  id: string;
  stopName: string;
  stopCode: string;
}

async function getCurrentUserId(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.user?.id ?? null;
}

/** Fetch IDs of the current user's saved routes. */
export async function fetchSavedRouteIds(): Promise<string[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];

  const { data, error } = await supabase
    .from('favorite_routes')
    .select('route_id')
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching saved route IDs:', error);
    throw new Error("Couldn't load saved routes.");
  }

  return (data ?? []).map((r) => r.route_id);
}

/** Fetch IDs of the current user's saved stops. */
export async function fetchSavedStopIds(): Promise<string[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];

  const { data, error } = await supabase
    .from('favorite_stops')
    .select('stop_id')
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching saved stop IDs:', error);
    throw new Error("Couldn't load saved stops.");
  }

  return (data ?? []).map((s) => s.stop_id);
}

/** Fetch lightweight saved routes and stops counts for the Home screen. */
export async function fetchSavedCounts(): Promise<{ routesCount: number; stopsCount: number }> {
  const userId = await getCurrentUserId();
  if (!userId) return { routesCount: 0, stopsCount: 0 };

  const [routesRes, stopsRes] = await Promise.all([
    supabase
      .from('favorite_routes')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId),
    supabase
      .from('favorite_stops')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId),
  ]);

  return {
    routesCount: routesRes.count ?? 0,
    stopsCount: stopsRes.count ?? 0,
  };
}

/** Fetch saved routes with route details (name, source, destination). */
export async function fetchSavedRoutesWithDetails(): Promise<SavedRouteItem[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];

  const { data, error } = await supabase
    .from('favorite_routes')
    .select(`
      route_id,
      routes (
        id,
        route_code,
        route_name,
        route_stops (
          stop_order,
          stops (
            stop_name,
            is_active
          )
        )
      )
    `)
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching saved routes with details:', error);
    throw new Error("Couldn't load saved routes.");
  }

  if (!data) return [];

  const items: SavedRouteItem[] = [];

  for (const fav of data) {
    const route = fav.routes;
    if (!route || !route.route_stops) continue;

    const sortedStops = [...route.route_stops]
      .filter((rs) => rs.stops && rs.stops.is_active)
      .sort((a, b) => a.stop_order - b.stop_order);

    if (sortedStops.length === 0) continue;

    const stopNames = sortedStops.map((rs) => rs.stops!.stop_name);

    items.push({
      id: route.id,
      routeCode: route.route_code,
      routeName: route.route_name,
      source: stopNames[0],
      destination: stopNames[stopNames.length - 1],
    });
  }

  return items;
}

/** Fetch saved stops with stop details (name, code). */
export async function fetchSavedStopsWithDetails(): Promise<SavedStopItem[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];

  const { data, error } = await supabase
    .from('favorite_stops')
    .select(`
      stop_id,
      stops (
        id,
        stop_name,
        stop_code
      )
    `)
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching saved stops with details:', error);
    throw new Error("Couldn't load saved stops.");
  }

  if (!data) return [];

  return data
    .filter((fav) => fav.stops)
    .map((fav) => ({
      id: fav.stops!.id,
      stopName: fav.stops!.stop_name,
      stopCode: fav.stops!.stop_code,
    }));
}

/** Save a route to favourites. */
export async function saveRoute(routeId: string): Promise<void> {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Sign in required.');

  const { error } = await supabase
    .from('favorite_routes')
    .insert({ user_id: userId, route_id: routeId });

  if (error) {
    if (error.code === '23505') return;
    console.error('Error saving route:', error);
    throw new Error("Couldn't save route.");
  }
}

/** Remove a route from favourites. */
export async function removeRoute(routeId: string): Promise<void> {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Sign in required.');

  const { error } = await supabase
    .from('favorite_routes')
    .delete()
    .eq('user_id', userId)
    .eq('route_id', routeId);

  if (error) {
    console.error('Error removing route:', error);
    throw new Error("Couldn't remove route.");
  }
}

/** Save a stop to favourites. */
export async function saveStop(stopId: string): Promise<void> {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Sign in required.');

  const { error } = await supabase
    .from('favorite_stops')
    .insert({ user_id: userId, stop_id: stopId });

  if (error) {
    if (error.code === '23505') return;
    console.error('Error saving stop:', error);
    throw new Error("Couldn't save stop.");
  }
}

/** Remove a stop from favourites. */
export async function removeStop(stopId: string): Promise<void> {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Sign in required.');

  const { error } = await supabase
    .from('favorite_stops')
    .delete()
    .eq('user_id', userId)
    .eq('stop_id', stopId);

  if (error) {
    console.error('Error removing stop:', error);
    throw new Error("Couldn't remove stop.");
  }
}
