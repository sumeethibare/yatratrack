import { supabase } from '@/lib/supabase';
import type { BusSearchItem, RouteStopDetail } from '@/types';

export interface RouteCatalogItem {
  id: string;
  routeCode: string;
  routeName: string;
  source: string;
  destination: string;
  stopsCount: number;
  busId: string | null;
}

export interface RouteDetails {
  id: string;
  routeCode: string;
  routeName: string;
  source: string;
  destination: string;
  routeStops: RouteStopDetail[];
  assignedBusId: string | null;
  assignedBusNumber: string | null;
}

type RawRouteStop = {
  stop_order: number;
  stops: {
    id: string;
    stop_name: string;
    stop_code: string;
    latitude: number;
    longitude: number;
    is_active: boolean;
  } | null;
};

/**
 * Transform raw route_stops join data into sorted RouteStopDetail[].
 */
function buildRouteStops(rawRouteStops: RawRouteStop[]): RouteStopDetail[] {
  return rawRouteStops
    .filter((rs) => rs.stops && rs.stops.is_active)
    .sort((a, b) => a.stop_order - b.stop_order)
    .map((rs) => ({
      id: rs.stops!.id,
      stopName: rs.stops!.stop_name,
      stopCode: rs.stops!.stop_code,
      stopOrder: rs.stop_order,
      latitude: rs.stops!.latitude,
      longitude: rs.stops!.longitude,
    }));
}

const BUS_SELECT = `
  id,
  bus_number,
  display_name,
  bus_route_assignments (
    is_active,
    routes (
      id,
      route_name,
      route_stops (
        stop_order,
        stops (
          id,
          stop_name,
          stop_code,
          latitude,
          longitude,
          is_active
        )
      )
    )
  )
`;

/**
 * Fetch the list of active buses with their active route assignments and stop sequences.
 */
export async function fetchBusesCatalog(): Promise<BusSearchItem[]> {
  const { data, error } = await supabase.from('buses').select(BUS_SELECT);

  if (error) {
    console.error('Error fetching buses catalog:', error);
    throw new Error("Couldn't load bus information.");
  }

  if (!data) return [];

  const catalogItems: BusSearchItem[] = [];

  for (const bus of data) {
    const activeAssignment = bus.bus_route_assignments?.find((a) => a.is_active);
    if (!activeAssignment || !activeAssignment.routes) continue;

    const route = activeAssignment.routes;
    if (!route.route_stops || route.route_stops.length === 0) continue;

    const routeStops = buildRouteStops(route.route_stops);
    if (routeStops.length === 0) continue;

    const stopNames = routeStops.map((rs) => rs.stopName);

    catalogItems.push({
      id: bus.id,
      busNumber: bus.bus_number,
      routeId: route.id,
      routeName: route.route_name,
      source: stopNames[0],
      destination: stopNames[stopNames.length - 1],
      stops: stopNames,
      routeStops,
    });
  }

  return catalogItems.sort((a, b) => a.busNumber.localeCompare(b.busNumber));
}

/**
 * Fetch the unique list of active routes and their stop sequences, including their assigned bus ID.
 */
export async function fetchRoutesCatalog(): Promise<RouteCatalogItem[]> {
  const { data, error } = await supabase.from('routes').select(`
    id,
    route_code,
    route_name,
    bus_route_assignments (
      is_active,
      bus_id
    ),
    route_stops (
      stop_order,
      stops (
        id,
        stop_name,
        stop_code,
        latitude,
        longitude,
        is_active
      )
    )
  `);

  if (error) {
    console.error('Error fetching routes catalog:', error);
    throw new Error("Couldn't load routes information.");
  }

  if (!data) return [];

  const catalogItems: RouteCatalogItem[] = [];

  for (const route of data) {
    if (!route.route_stops || route.route_stops.length === 0) continue;

    const routeStops = buildRouteStops(route.route_stops);
    if (routeStops.length === 0) continue;

    const activeAssignment = route.bus_route_assignments?.find((a) => a.is_active);

    catalogItems.push({
      id: route.id,
      routeCode: route.route_code,
      routeName: route.route_name,
      source: routeStops[0].stopName,
      destination: routeStops[routeStops.length - 1].stopName,
      stopsCount: routeStops.length,
      busId: activeAssignment ? activeAssignment.bus_id : null,
    });
  }

  return catalogItems.sort((a, b) => a.routeCode.localeCompare(b.routeCode));
}

/**
 * Fetch a single bus and its route stops sequence by ID.
 * Supports passing either a Bus ID or a Route ID.
 */
export async function fetchBusDetailsById(id: string): Promise<BusSearchItem | null> {
  let { data, error } = await supabase
    .from('buses')
    .select(BUS_SELECT)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error(`Error fetching bus details for ID ${id}:`, error);
    throw new Error("Couldn't load bus information.");
  }

  if (!data) {
    const { data: assignment, error: assignmentError } = await supabase
      .from('bus_route_assignments')
      .select('bus_id')
      .eq('route_id', id)
      .eq('is_active', true)
      .maybeSingle();

    if (assignmentError) {
      console.error(`Error fetching assignments for route ${id}:`, assignmentError);
      throw new Error("Couldn't load bus information.");
    }

    if (assignment) {
      const { data: busData, error: busError } = await supabase
        .from('buses')
        .select(BUS_SELECT)
        .eq('id', assignment.bus_id)
        .maybeSingle();

      if (busError) {
        console.error(`Error fetching bus details by resolved ID ${assignment.bus_id}:`, busError);
        throw new Error("Couldn't load bus information.");
      }

      data = busData;
    }
  }

  if (!data) return null;

  const activeAssignment = data.bus_route_assignments?.find((a) => a.is_active);
  if (!activeAssignment || !activeAssignment.routes) return null;

  const route = activeAssignment.routes;
  if (!route.route_stops || route.route_stops.length === 0) return null;

  const routeStops = buildRouteStops(route.route_stops);
  if (routeStops.length === 0) return null;

  const stopNames = routeStops.map((rs) => rs.stopName);

  return {
    id: data.id,
    busNumber: data.bus_number,
    routeId: route.id,
    routeName: route.route_name,
    source: stopNames[0],
    destination: stopNames[stopNames.length - 1],
    stops: stopNames,
    routeStops,
  };
}

/**
 * Fetch a single route by ID with its ordered stops and currently assigned bus.
 */
export async function fetchRouteDetailsById(routeId: string): Promise<RouteDetails | null> {
  const { data, error } = await supabase
    .from('routes')
    .select(`
      id,
      route_code,
      route_name,
      bus_route_assignments (
        is_active,
        bus_id,
        buses (
          bus_number
        )
      ),
      route_stops (
        stop_order,
        stops (
          id,
          stop_name,
          stop_code,
          latitude,
          longitude,
          is_active
        )
      )
    `)
    .eq('id', routeId)
    .maybeSingle();

  if (error) {
    console.error(`Error fetching route details for ID ${routeId}:`, error);
    throw new Error("Couldn't load route information.");
  }

  if (!data || !data.route_stops || data.route_stops.length === 0) return null;

  const routeStops = buildRouteStops(data.route_stops);
  if (routeStops.length === 0) return null;

  const activeAssignment = data.bus_route_assignments?.find((a) => a.is_active);
  const assignedBus = activeAssignment?.buses as { bus_number: string } | null | undefined;

  return {
    id: data.id,
    routeCode: data.route_code,
    routeName: data.route_name,
    source: routeStops[0].stopName,
    destination: routeStops[routeStops.length - 1].stopName,
    routeStops,
    assignedBusId: activeAssignment?.bus_id ?? null,
    assignedBusNumber: assignedBus?.bus_number ?? null,
  };
}
