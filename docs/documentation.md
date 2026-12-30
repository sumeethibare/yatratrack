# YatraTrack Passenger App
## Complete Development & Implementation Documentation (Steps 1 to 14)

---

## 1. Executive Summary & Architecture

The **YatraTrack Passenger App** is a high-performance, responsive React Native mobile application built on the Expo framework (SDK 54). It is specifically optimized for Android and designed for public transit users to search for routes, view bus timetables, manage favorites, view stop maps, and track real-time transit alerts.

### Platform constraints
* **Target OS:** Android Only (iOS/Web explicitly disabled).
* **Workflow:** Expo Managed Workflow (no manual native folders like `android/` or `ios/` are tracked or maintained in version control).
* **Backend:** Supabase (PostgreSQL database, Row Level Security, and App Authentication).

---

## 2. Step-by-Step Implementation Details

### Step 1: Project Initialization & Structure Setup
* **Objective:** Establish the React Native project with Expo SDK 54, Expo Router, and TypeScript.
* **Details:**
  * Initialized the Expo app in the `passenger-app` directory.
  * Configured `tsconfig.json` in strict mode to ensure strict type checking across all modules.
  * Set up standard directory structure: `app/` (for Expo Router screens), `src/` (for reusable codebase containing `components/`, `services/`, `context/`, `types/`, and `lib/`), and `constants/` (for app configuration/theme).
  * Added core dependencies including `@expo/vector-icons`, `expo-router`, `expo-constants`, `expo-system-ui`, and `expo-status-bar`.

### Step 2: Bottom-Tab Navigation & UI Foundations
* **Objective:** Create the main shell of the passenger app with bottom tab navigation.
* **Details:**
  * Implemented bottom-tab routing in [`app/(tabs)/_layout.tsx`](file:///c:/Projects/YatraTrack/passenger-app/app/(tabs)/_layout.tsx) with custom navigation options (bottom borders, icon mapping, active/inactive states).
  * Configured five root tabs:
    1. **Home (`/`):** Dashboard with quick actions, active search banner, and saved journeys.
    2. **Search (`/search`):** Search portal for buses and routes.
    3. **Routes (`/routes`):** Catalog list of local transit lines.
    4. **Saved (`/saved`):** Bookmark dashboard for passenger's favorite routes and stops.
    5. **Profile (`/profile`):** User profile page and account credentials login forms.
  * Designed reusable thematic components such as `HomeHeader`, `HomeSearchCard`, and `QuickActionCard` using React Native `StyleSheet` styling.

### Step 3: Local Bus Search Engine
* **Objective:** Build a responsive client-side bus search interface.
* **Details:**
  * Implemented a search input field in [`app/(tabs)/search.tsx`](file:///c:/Projects/YatraTrack/passenger-app/app/(tabs)/search.tsx) with instant query clearing, keyboard auto-dismissal, and interactive focus states.
  * Integrated a Karnataka mock transit dataset (Bengaluru ➔ Mysuru, Hubballi ➔ Dharwad, Belagavi ➔ Hubballi, Shivamogga ➔ Bengaluru, Mangaluru ➔ Udupi, Ballari ➔ Hosapete).
  * Designed the search results layout using `SearchResultCard`, displaying the bus name, route description, active assignment badge, and route metadata.

### Step 4: Local Route Catalog & Bus Details Screen
* **Objective:** Create route navigation flows and structured bus details timelines.
* **Details:**
  * Developed the Routes browsing screen in [`app/(tabs)/routes.tsx`](file:///c:/Projects/YatraTrack/passenger-app/app/(tabs)/routes.tsx) showcasing unique route listings.
  * Registered dynamic stack route `app/bus/[id].tsx` to display bus profiles above the tab bar.
  * Designed a vertical timelines component (`RouteStopsTimeline`) listing stops sequentially. First stop is visually marked as "Origin" (Indigo styling) and the last stop as "Destination" (Red styling), with intermediate stops marked with gray indexing.
  * Set up fallback states for missing or invalid IDs, offering actions to return users to the search dashboard.

### Step 5: Supabase Database Migration & Catalog Schema
* **Objective:** Design the relational database schema and apply migrations.
* **Details:**
  * Created the PostgreSQL database tables on Supabase:
    * `routes`: Stores route codes, names, origin, destination, and status.
    * `stops`: Reusable stops lookup table containing coordinates (`latitude`/`longitude`) and stop codes.
    * `route_stops`: Junction table mapping stop progression along routes using `stop_sequence` numbers.
    * `buses`: Stores bus vehicle registration numbers, models, and operating status.
    * `bus_route_assignments`: Maps buses to their active route assignments.
  * **Security (Row Level Security):** Enabled RLS on all 5 tables. Granted explicit `SELECT` privileges to `anon` (anonymous) and `authenticated` roles only for active records. Revoked all client-side write permissions (`INSERT`/`UPDATE`/`DELETE`).
  * **Seeding:** Created `supabase/seed.sql` to populate catalog schemas with realistic prototype data matching the Karnataka demo network.
  * **Type Generation:** Used Supabase MCP to automatically compile database types into [`src/types/database.types.ts`](file:///c:/Projects/YatraTrack/passenger-app/src/types/database.types.ts).

### Step 6: Supabase Client Integration & Catalog Service
* **Objective:** Replace local mock data with dynamic database services.
* **Details:**
  * Configured `@supabase/supabase-js` client in [`src/lib/supabase.ts`](file:///c:/Projects/YatraTrack/passenger-app/src/lib/supabase.ts) with `react-native-url-polyfill`.
  * Implemented [`src/services/catalogService.ts`](file:///c:/Projects/YatraTrack/passenger-app/src/services/catalogService.ts) to query the active catalog dynamically.
  * Updated `app/(tabs)/search.tsx`, `app/(tabs)/routes.tsx`, and `app/bus/[id].tsx` to pull data from Supabase, handling loading indicators, empty lists, and error recovery states with retry CTA actions.

### Step 7: Supabase Authentication & Passenger Profiles
* **Objective:** Set up user session persistence and profile management.
* **Details:**
  * Installed `@react-native-async-storage/async-storage` and linked it to the Supabase client to support local auth session persistence across app restarts.
  * Created [`src/context/AuthContext.tsx`](file:///c:/Projects/YatraTrack/passenger-app/src/context/AuthContext.tsx) to manage active login sessions (`signIn`, `signUp`, `signOut` actions) and wrap the navigation tree.
  * Created the `profiles` table in Supabase (RLS restricted to the owning authenticated user: `id = auth.uid()`).
  * Programmed lazy profile creation on the client (profile record is created only after successful credentials confirmation).
  * Rebuilt `app/(tabs)/profile.tsx` with a dual-layout interface:
    * **Signed-out View:** Credentials forms validating inputs (trims email, min-length password constraints) and toggle modes.
    * **Signed-in View:** Initials avatar, editable profile display name (with optimistic updates and loading states), and a sign-out button.

### Step 8: Passenger Favourites & Route Details Screen
* **Objective:** Allow users to bookmark their favorite routes and stops.
* **Details:**
  * Applied migrations to create `favorite_routes` and `favorite_stops` on Supabase (secured via RLS policies so users can only perform CRUD operations on their own bookmarks: `user_id = auth.uid()`).
  * Created [`src/services/favoritesService.ts`](file:///c:/Projects/YatraTrack/passenger-app/src/services/favoritesService.ts) for bookmarked data CRUD operations.
  * Designed the Route details screen (`app/route/[id].tsx`) resolving stops from route IDs.
  * Integrated bookmark action triggers directly into the timeline cards and headers.
  * Implemented a guest fallback system: unsigned passengers attempting to bookmark are redirected to the Profile tab with an informative prompt.
  * Redesigned the Saved tab (`app/(tabs)/saved.tsx`) to pull live bookmark counts, displaying structured routes and stops lists with swipe-to-remove actions.

### Step 9: Static Stop Route Maps
* **Objective:** Render geographic stop points using maps.
* **Details:**
  * Integrated `react-native-maps` to display maps on route and bus details screens.
  * Created the [`src/components/maps/RouteMap.tsx`](file:///c:/Projects/YatraTrack/passenger-app/src/components/maps/RouteMap.tsx) component:
    * Dynamically filters out zero or placeholder coordinates (`0.0, 0.0`) to avoid rendering incorrect pins.
    * Renders numbered map markers representing stop sequences.
    * Utilizes distinct branding colors for pins (Indigo origin pin, Red destination pin, Gray intermediate pins).
    * Fits map bounds to show all pins using `fitToCoordinates` once layout completes.
    * Displays a clean empty state card when no coordinates are available.

### Step 10: Online Schedules & Platforms
* **Objective:** Support timetable queries from the remote database catalog.
* **Details:**
  * Applied migration to create the `schedules` table with fields for departure/arrival times, operating weekdays array, and platform designations.
  * Set up database RLS policies to restrict schedules visibility to active routes and vehicles.
  * Created [`src/services/scheduleService.ts`](file:///c:/Projects/YatraTrack/passenger-app/src/services/scheduleService.ts) to retrieve schedules sorted chronologically by departure times.
  * Created `BusScheduleList` component displaying departures in AM/PM format, next-day offset indicators (+1 Day), platform tags, and weekday tags.
  * Integrated schedules list into bus and route details screens beneath the maps.

### Step 11: Offline Timetable Caching
* **Objective:** Cache schedules locally to ensure offline usability.
* **Details:**
  * Built [`src/services/timetableCache.ts`](file:///c:/Projects/YatraTrack/passenger-app/src/services/timetableCache.ts) using `AsyncStorage` to store versioned schedule payloads under key `@yatratrack/timetable:v1`.
  * Implemented validation checking logic (`validateCacheData`) to verify cache payloads and discard corrupted entries.
  * Developed the Offline Timetable screen (`app/timetable.tsx`) executing a cache-first lifecycle:
    * Loads cached schedules instantly for offline access.
    * Performs a background fetch to update the cache when network access is online.
    * Preserves valid cached data if remote requests fail (preventing cache deletion on connection timeouts).
    * Displays status banners indicating synchronization states: *Online • Synced: [Time]*, *Saved timetable • Cached: [Time]*, or *Updating...*.
  * Linked the home page's offline timetable button directly to `/timetable`.

### Step 12: In-App Service Alerts
* **Objective:** Build an alert center highlighting transit issues.
* **Details:**
  * Created the `service_alerts` table on Supabase (RLS grants public read access to active alerts operating within their validity window; client writes are completely disabled).
  * Added severity levels (`info`, `warning`, `critical`) and check constraints to limit input string lengths.
  * Created [`src/services/alertsService.ts`](file:///c:/Projects/YatraTrack/passenger-app/src/services/alertsService.ts) to query active alerts count and list.
  * Added a pressable bell icon and active alerts count badge to `HomeHeader`.
  * Created the Alerts screen (`app/alerts.tsx`) displaying cards color-coded by severity, route/bus identifier badges, pull-to-refresh sync, and retry states.

### Step 13: EAS Android Development Build Setup
* **Objective:** Configure EAS Build for Android standalone package generation.
* **Details:**
  * Linked local project to EAS Project ID `8451bfb3-f2ed-4c8f-9f5b-ad9f3daa6578` owned by `yatratrack` with package name `com.yatratrack.passenger` under the managed Expo workflow.
  * Configured `development` build profile in [`eas.json`](file:///c:/Projects/YatraTrack/passenger-app/eas.json) to set `developmentClient: true`, `distribution: internal`, and output type to APK (`"buildType": "apk"`).
  * Documented transition from Expo Go to custom development builds (`expo-dev-client`) to support custom native modules.

### Step 14: Google Maps Integration for EAS
* **Objective:** Integrate native Google Maps on Android via EAS Build.
* **Details:**
  * Created the dynamic configuration wrapper [`app.config.js`](file:///c:/Projects/YatraTrack/passenger-app/app.config.js) that reads `GOOGLE_MAPS_API_KEY` from the environment.
  * Linked `eas.json` development build profile to the EAS `development` environment via `"environment": "development"`.
  * Created a local Expo config plugin [`plugins/react-native-maps-plugin.js`](file:///c:/Projects/YatraTrack/passenger-app/plugins/react-native-maps-plugin.js) to map the `androidGoogleMapsApiKey` prop into the standard native config, resolving the config plugin error on clean EAS build servers.
  * Configured `RouteMap.tsx` to set the MapView provider to `PROVIDER_GOOGLE` to render native Google Maps.
  * Updated `.env.example` to remove the outdated `EXPO_PUBLIC_` client prefix and secure key credentials.

---

## 3. Database Schema Overview

```mermaid
erDiagram
    routes {
        uuid id PK
        varchar route_code
        varchar route_name
        varchar origin
        varchar destination
        boolean is_active
        timestamp created_at
    }
    stops {
        uuid id PK
        varchar stop_code
        varchar stop_name
        numeric latitude
        numeric longitude
        timestamp created_at
    }
    route_stops {
        uuid id PK
        uuid route_id FK
        uuid stop_id FK
        integer stop_sequence
    }
    buses {
        uuid id PK
        varchar bus_number
        varchar bus_model
        varchar status
        timestamp created_at
    }
    bus_route_assignments {
        uuid id PK
        uuid bus_id FK
        uuid route_id FK
        boolean is_active
        timestamp assigned_at
    }
    profiles {
        uuid id PK
        varchar display_name
        timestamp updated_at
    }
    favorite_routes {
        uuid id PK
        uuid user_id FK
        uuid route_id FK
        timestamp created_at
    }
    favorite_stops {
        uuid id PK
        uuid user_id FK
        uuid stop_id FK
        timestamp created_at
    }
    schedules {
        uuid id PK
        uuid route_id FK
        uuid bus_id FK
        time departure_time
        time arrival_time
        integer day_offset
        text service_days
        varchar platform
        timestamp created_at
    }
    service_alerts {
        uuid id PK
        varchar title
        text description
        varchar severity
        uuid route_id FK
        uuid bus_id FK
        timestamp start_time
        timestamp end_time
        timestamp created_at
    }

    routes ||--o{ route_stops : "defines"
    stops ||--o{ route_stops : "referenced"
    buses ||--o{ bus_route_assignments : "assigned"
    routes ||--o{ bus_route_assignments : "operating"
    profiles ||--o{ favorite_routes : "bookmarks"
    routes ||--o{ favorite_routes : "referenced"
    profiles ||--o{ favorite_stops : "bookmarks"
    stops ||--o{ favorite_stops : "referenced"
    routes ||--o{ schedules : "timetable"
    buses ||--o{ schedules : "timetable"
    routes ||--o{ service_alerts : "applies"
    buses ||--o{ service_alerts : "applies"
```

---

## 4. Key Configuration Files Reference

### `eas.json`
```json
{
  "cli": {
    "version": ">= 21.0.2",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "environment": "development",
      "android": {
        "buildType": "apk"
      }
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

### `app.config.js`
```javascript
module.exports = ({ config }) => {
  const baseConfig = config || {};
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";

  return {
    ...baseConfig,
    android: {
      ...baseConfig.android,
      config: {
        ...baseConfig.android?.config,
        googleMaps: {
          apiKey: apiKey
        }
      }
    },
    plugins: [
      ...(baseConfig.plugins || []),
      [
        "./plugins/react-native-maps-plugin.js",
        {
          "androidGoogleMapsApiKey": apiKey
        }
      ]
    ]
  };
};
```
