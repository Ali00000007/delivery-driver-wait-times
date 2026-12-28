# DeliveryApp

DeliveryApp is an Expo Router app for drivers. It uses Supabase for authentication and driver/check-in data, shows nearby restaurants on a map, and can open navigation directions for a selected restaurant. The repo also includes a small Express proxy server for Overpass API requests.

## Features

- Email/password sign-up and sign-in with Supabase Auth
- Automatic driver profile creation after login
- Location-aware restaurant discovery on a map
- Restaurant markers with directions integration
- Live check-in state and restaurant wait-time data
- Restaurant analytics based on historical check-ins
- Overpass proxy server for fetching OpenStreetMap restaurant data

## Tech Stack

- Expo SDK 58
- Expo Router
- React Native 0.88
- Supabase
- Express
- Jest for tests

## Prerequisites

- Node.js 22.13 or newer
- npm
- A Supabase project

## Environment Variables

Create a `.env.local` file in the project root with:

```bash
EXPO_PUBLIC_SUPABASE_URL=your-supabase-url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Optional:

```bash
EXPO_PUBLIC_SERVER_URL=http://localhost:3000
```

If `EXPO_PUBLIC_SERVER_URL` is not set, the app falls back to `http://localhost:3000` when running locally.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start the Overpass proxy server in one terminal:

```bash
node server/server.js
```

3. Start the Expo app in another terminal:

```bash
npm run start
```

You can also run platform-specific targets with:

- `npm run android`
- `npm run ios`
- `npm run web`

## Testing

Run the test suite with:

```bash
npm test
```

Other useful checks:

```bash
npm run typecheck
npm run test:coverage
```

## Project Structure

- `app/` Expo Router screens and layouts
- `components/` shared UI components
- `hooks/` data and state hooks
- `lib/` API clients, services, and utilities
- `provider/` auth and location context providers
- `server/` Express Overpass proxy
- `__tests__/` unit and component tests

## Notes

- The app expects Supabase tables and views used by the services in `lib/services`.
- Restaurant data is fetched from OpenStreetMap via Overpass, then enriched with Supabase stats.
- The app uses secure session storage through `expo-secure-store`.