export type RouteStopDetail = {
  id: string;
  stopName: string;
  stopCode: string;
  stopOrder: number;
  latitude: number;
  longitude: number;
};

export type BusSearchItem = {
  id: string;
  busNumber: string;
  routeId: string;
  routeName: string;
  source: string;
  destination: string;
  stops: string[];
  routeStops: RouteStopDetail[];
};

export interface BusSchedule {
  id: string;
  routeId: string;
  busId: string;
  busNumber?: string;
  busDisplayName?: string | null;
  departureTime: string;
  arrivalTime: string;
  arrivalDayOffset: number;
  serviceDays: number[];
  platform: string | null;
  isActive: boolean;
}

export interface ServiceAlert {
  id: string;
  route_id: string | null;
  bus_id: string | null;
  alert_type: 'general' | 'delay' | 'cancellation' | 'route_change' | 'emergency';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  starts_at: string;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
  routes?: {
    id: string;
    route_name: string;
    route_code: string;
  } | null;
  buses?: {
    id: string;
    bus_number: string;
    display_name: string | null;
  } | null;
}

export interface BusCurrentState {
  bus_id: string;
  route_id: string;
  latitude: number;
  longitude: number;
  speed_kph: number | null;
  heading_degrees: number | null;
  recorded_at: string;
  received_at: string;
}

export interface BusRouteProgress {
  bus_id: string;
  route_id: string;
  current_stop_id: string | null;
  next_stop_id: string | null;
  status: 'on_time' | 'delayed' | 'reached_destination' | 'out_of_service';
  delay_minutes: number;
  updated_at: string;
}

export interface BusStopPrediction {
  bus_id: string;
  stop_id: string;
  estimated_arrival_at: string;
  predicted_at: string;
}

export interface PassengerProfile {
  id: string;
  display_name: string | null;
  created_at: string;
  updated_at: string;
}
