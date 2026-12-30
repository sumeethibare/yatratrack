# YatraTrack Admin Panel Handoff Documentation

This document outlines the shared database resources, security policies, environment variables, and functional requirements to guide the implementation of the **YatraTrack Admin Panel**.

---

## 1. Shared Supabase Tables & Relationships

The transit system is built on 13 public database tables. The schema and foreign key relationships are structured as follows:

```mermaid
erDiagram
    routes ||--o{ route_stops : "has"
    stops ||--o{ route_stops : "references"
    routes ||--o{ bus_route_assignments : "assigned to"
    buses ||--o{ bus_route_assignments : "assigned to"
    routes ||--o{ schedules : "scheduled on"
    buses ||--o{ schedules : "scheduled on"
    routes ||--o{ service_alerts : "applies to"
    buses ||--o{ service_alerts : "applies to"
    buses ||--|| bus_current_state : "telemetry for"
    routes ||--o{ bus_current_state : "on route"
    buses ||--|| bus_route_progress : "progress for"
    routes ||--o{ bus_route_progress : "on route"
    buses ||--o{ bus_stop_predictions : "ETA predictions"
    stops ||--o{ bus_stop_predictions : "predicted at"
    profiles ||--|| auth_users : "linked to"
```

### Table Definitions

1. **`public.routes`** (Transit lines)
   - `id` (uuid, Primary Key)
   - `route_code` (text, Unique, check length > 0)
   - `route_name` (text, check length > 0)
   - `is_active` (boolean, default true)
   - `created_at` (timestamptz, default now())

2. **`public.stops`** (Geographic bus stops)
   - `id` (uuid, Primary Key)
   - `stop_code` (text, Unique, check length > 0)
   - `stop_name` (text, check length > 0)
   - `latitude` (double precision, check between -90 and 90)
   - `longitude` (double precision, check between -180 and 180)
   - `is_active` (boolean, default true)
   - `created_at` (timestamptz, default now())

3. **`public.route_stops`** (Sequence of stops along a route)
   - `route_id` (uuid, Foreign Key ➔ `routes.id` on delete cascade)
   - `stop_id` (uuid, Foreign Key ➔ `stops.id` on delete restrict)
   - `stop_order` (integer, check > 0)
   - `created_at` (timestamptz, default now())
   - *Composite Primary Key:* `(route_id, stop_order)`

4. **`public.buses`** (Fleet vehicles)
   - `id` (uuid, Primary Key)
   - `bus_number` (text, Unique, check length > 0)
   - `display_name` (text, nullable)
   - `is_active` (boolean, default true)
   - `created_at` (timestamptz, default now())

5. **`public.bus_route_assignments`** (Active bus-to-route assignments)
   - `id` (uuid, Primary Key)
   - `bus_id` (uuid, Foreign Key ➔ `buses.id` on delete cascade)
   - `route_id` (uuid, Foreign Key ➔ `routes.id` on delete cascade)
   - `is_active` (boolean, default true)
   - `assigned_at` (timestamptz, default now())
   - *Unique Index:* `bus_route_assignments_one_active_idx` on `(bus_id)` where `(is_active = true)` (strictly limits each bus to at most one active route assignment)

6. **`public.schedules`** (Static transit timetables)
   - `id` (uuid, Primary Key)
   - `route_id` (uuid, Foreign Key ➔ `routes.id` on delete cascade)
   - `bus_id` (uuid, Foreign Key ➔ `buses.id` on delete cascade)
   - `departure_time` (time without time zone)
   - `arrival_time` (time without time zone)
   - `arrival_day_offset` (smallint, 0 or 1)
   - `service_days` (smallint[], values 0-6 check)
   - `platform` (varchar(20), check length <= 20)
   - `is_active` (boolean, default true)
   - `created_at` (timestamptz, default now())

7. **`public.service_alerts`** (Service disruptions and alerts)
   - `id` (uuid, Primary Key)
   - `route_id` (uuid, Foreign Key ➔ `routes.id` on delete set null, nullable)
   - `bus_id` (uuid, Foreign Key ➔ `buses.id` on delete set null, nullable)
   - `alert_type` (text, check in: general, delay, cancellation, route_change, emergency)
   - `severity` (text, check in: info, warning, critical)
   - `title` (text, check length > 0)
   - `message` (text, check length > 0)
   - `starts_at` (timestamptz, default now())
   - `ends_at` (timestamptz, nullable)
   - `is_active` (boolean, default true)
   - `created_at` (timestamptz, default now())

8. **`public.profiles`** (User accounts)
   - `id` (uuid, Primary Key, Foreign Key ➔ `auth.users.id` on delete cascade)
   - `display_name` (text, check length <= 100, nullable)
   - `created_at` (timestamptz, default now())
   - `updated_at` (timestamptz, default now())

9. **`public.favorite_routes`** (Passenger bookmark junction)
   - `user_id` (uuid, Foreign Key ➔ `auth.users.id` on delete cascade)
   - `route_id` (uuid, Foreign Key ➔ `routes.id` on delete cascade)
   - `created_at` (timestamptz, default now())
   - *Composite Primary Key:* `(user_id, route_id)`

10. **`public.favorite_stops`** (Passenger bookmark junction)
    - `user_id` (uuid, Foreign Key ➔ `auth.users.id` on delete cascade)
    - `stop_id` (uuid, Foreign Key ➔ `stops.id` on delete cascade)
    - `created_at` (timestamptz, default now())
    - *Composite Primary Key:* `(user_id, stop_id)`

11. **`public.bus_current_state`** (Live bus GPS tracking)
    - `bus_id` (uuid, Primary Key, Foreign Key ➔ `buses.id` on delete cascade)
    - `route_id` (uuid, Foreign Key ➔ `routes.id` on delete cascade)
    - `latitude` (double precision, check -90 to 90)
    - `longitude` (double precision, check -180 to 180)
    - `speed_kph` (double precision, check >= 0, nullable)
    - `heading_degrees` (double precision, check between 0 and 360, nullable)
    - `recorded_at` (timestamptz)
    - `received_at` (timestamptz, default now())

12. **`public.bus_route_progress`** (Live bus route stop status)
    - `bus_id` (uuid, Primary Key, Foreign Key ➔ `buses.id` on delete cascade)
    - `route_id` (uuid, Foreign Key ➔ `routes.id` on delete cascade)
    - `current_stop_id` (uuid, Foreign Key ➔ `stops.id` on delete set null, nullable)
    - `next_stop_id` (uuid, Foreign Key ➔ `stops.id` on delete set null, nullable)
    - `status` (text, check in: on_time, delayed, reached_destination, out_of_service)
    - `delay_minutes` (integer, check >= 0, default 0)
    - `updated_at` (timestamptz, default now())

13. **`public.bus_stop_predictions`** (Dynamic ETA predictions per stop)
    - `bus_id` (uuid, Foreign Key ➔ `buses.id` on delete cascade)
    - `stop_id` (uuid, Foreign Key ➔ `stops.id` on delete cascade)
    - `estimated_arrival_at` (timestamptz)
    - `predicted_at` (timestamptz, default now())
    - *Composite Primary Key:* `(bus_id, stop_id)`

---

## 2. Table Access Permissions (Public-Read & Admin-Write)

| Table | Anonymous / Guest Role (`anon`) | Authenticated Role (`authenticated`) | Service Role / Admin Ingestion (`service_role`) |
| :--- | :---: | :---: | :---: |
| `routes` | SELECT | SELECT | ALL (CRUD) |
| `stops` | SELECT | SELECT | ALL (CRUD) |
| `route_stops` | SELECT | SELECT | ALL (CRUD) |
| `buses` | SELECT | SELECT | ALL (CRUD) |
| `bus_route_assignments` | SELECT | SELECT | ALL (CRUD) |
| `schedules` | SELECT | SELECT | ALL (CRUD) |
| `service_alerts` | SELECT | SELECT | ALL (CRUD) |
| `bus_current_state` | SELECT | SELECT | ALL (CRUD) |
| `bus_route_progress` | SELECT | SELECT | ALL (CRUD) |
| `bus_stop_predictions` | SELECT | SELECT | ALL (CRUD) |
| `profiles` | None | SELECT / INSERT / UPDATE (Own records) | ALL (CRUD) |
| `favorite_routes` | None | SELECT / INSERT / DELETE (Own records) | ALL (CRUD) |
| `favorite_stops` | None | SELECT / INSERT / DELETE (Own records) | ALL (CRUD) |

---

## 3. Realtime Database Subscription Configuration

The following tables must be added to the Supabase WebSocket realtime publication (`supabase_realtime`) to support active tracking:
- `public.bus_current_state` (realtime coordinates)
- `public.bus_route_progress` (realtime stops progress)
- `public.bus_stop_predictions` (realtime ETAs updates)

The Passenger App subscribes to these tables via channel topics filtering by bus ID:
* `bus-location:${busId}` ➔ PostgreSQL Changes on `bus_current_state` for `bus_id=eq.${busId}`
* `bus-progress:${busId}` ➔ PostgreSQL Changes on `bus_route_progress` and `bus_stop_predictions` for `bus_id=eq.${busId}`

---

## 4. Authentication & RLS Summary

- **Supabase Auth Provider:** Core email/password sign-in and sign-up are enabled.
- **Anonymous Access:** The passenger app enables public/unauthenticated browsing (`isGuest = true`). Public browsing uses the `anon` key to query routes, stops, schedules, active service alerts, live coordinates, and ETAs.
- **Row-Level Security (RLS) Rules:**
  - Catalog read actions enforce checking `is_active = true`.
  - Operational/telemetry records (`bus_current_state`, `bus_route_progress`, `bus_stop_predictions`) permit reading only if associated buses and routes are active (`is_active = true` on `buses` and `routes`).
  - Account profiles and bookmarks are isolated. Users can only select, insert, update, or delete records where the record `user_id` / `id` matches `auth.uid()`.
  - Write privileges for catalog tables, timetables, service alerts, and telemetry coordinates are completely revoked from `anon` and `authenticated` roles to block client-side modifications.

---

## 5. Environment Variables Configuration

The Passenger App relies on the following environment variables. The Admin Panel must support or be configured with equivalent endpoint bindings:

```bash
# Supabase Connectivity
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY

# Native Map Compilation (EAS Native Injection Only)
GOOGLE_MAPS_API_KEY
```

---

## 6. Live Telemetry & Progress Data Contracts

The Admin Panel or backend ingestion scripts must publish location telemetry and calculated ETA predictions adhering strictly to these data contracts:

### A. Bus Location Telemetry (`public.bus_current_state`)
- `bus_id` (uuid, Primary Key)
- `route_id` (uuid, Foreign Key)
- `latitude` (double precision, valid coordinates)
- `longitude` (double precision, valid coordinates)
- `speed_kph` (double precision, non-negative)
- `heading_degrees` (double precision, 0 to <360)
- `recorded_at` (timestamptz, hardware GPS timestamp)
- `received_at` (timestamptz, database ingestion timestamp)

### B. Bus Stop Predictions (`public.bus_stop_predictions`)
- `bus_id` (uuid, Foreign Key)
- `stop_id` (uuid, Foreign Key)
- `estimated_arrival_at` (timestamptz, calculated absolute timestamp)
- `predicted_at` (timestamptz, timestamp when prediction was computed)

### C. Bus Route Progress (`public.bus_route_progress`)
- `bus_id` (uuid, Primary Key)
- `route_id` (uuid, Foreign Key)
- `current_stop_id` (uuid, Foreign Key, nullable)
- `next_stop_id` (uuid, Foreign Key, nullable)
- `status` (text enum: `on_time`, `delayed`, `reached_destination`, `out_of_service`)
- `delay_minutes` (integer, >= 0)
- `updated_at` (timestamptz, update timestamp)

---

## 7. Required Admin Panel Features

The future Admin Panel must implement the following operations:

1. **Transit Catalog Management (CRUD):**
   - Manage stops (create stop names, coordinates, and code tags).
   - Manage routes (assign names, codes, and order/sequence stops in `route_stops`).
   - Manage buses (maintain vehicle registration details, models, and active states).
   - Manage bus route assignments (dispatch buses to routes).

2. **Schedule Management (Timetables Editor):**
   - Create, edit, and disable timetable schedules.
   - Configure platform designations and operational service days.

3. **Disruption & Alert Center (Service Alerts):**
   - Publish service alerts associated with specific routes or buses.
   - Configure alert types (delay, cancel, route change, emergency) and severity ratings.
   - Set validity start and end timestamps.

4. **Telemetry Dashboard:**
   - Monitor live bus assignments, current speeds, headings, and delay minutes.

---

## 8. Deferred Telemetry and Ingestion Pipeline Specifications

The following features have been deferred from the Passenger App and must be built as part of the hardware/admin system:

1. **Hardware Telemetry Ingestion API:**
   - Secure endpoint to receive HTTPS/CoAP telemetry payloads from vehicle-mounted ESP32 GPS microcontrollers.
   - Token-based or API-key based authentication to prevent unauthorized bus current state updates.

2. **Realtime ETA Ingestion Engine:**
   - Background daemon or edge functions to recalculate ETA predictions whenever a new coordinates update is written to `bus_current_state`.
   - Automatic calculation of delay minutes and state transitions (e.g. updating `current_stop_id` and `next_stop_id` as the bus crosses geographic geofences).
