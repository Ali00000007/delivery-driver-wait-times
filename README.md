# Delivery Driver Wait Times

A mobile app that shows delivery drivers how busy a restaurant is **before** they accept an order.

Drivers for apps like Deliveroo, Uber Eats and Just Eat are usually paid per delivery, so time spent waiting for food is unpaid. This app lets drivers check in when they arrive and check out when they leave. Those check-ins become live driver counts and average wait times that every other driver can see.

I built it as my final year project for BSc Computer Science at the University of Portsmouth.

## Screenshots

| Nearby restaurants | Restaurant details | Current wait |
| :---: | :---: | :---: |
| <img src="docs/screenshots/restaurants.png" width="240" alt="List of nearby restaurants with drivers waiting and average wait" /> | <img src="docs/screenshots/restaurant-details.png" width="240" alt="Restaurant details with a chart of wait times by hour" /> | <img src="docs/screenshots/current-restaurant.png" width="240" alt="Timer for the current check-in" /> |

*The wait times shown include test check-ins.*

## Features

- **Map and list** of restaurants near the driver, from OpenStreetMap
- **Check in and out**, with a timer for the current wait
- **Live driver counts** that update when any driver checks in or out
- **Wait times by hour**, so drivers can see when a restaurant is slow
- **Directions** to a restaurant in Apple Maps or Google Maps
- **Email sign-up and sign-in**

## How it works

```mermaid
flowchart LR
    App["Mobile app<br/>React Native, Expo"]
    DB[("Supabase<br/>Auth, PostgreSQL, Realtime")]
    Proxy["Proxy server<br/>Node.js, Express"]
    OSM["Overpass API servers<br/>OpenStreetMap"]

    App <-->|"check-ins, live updates"| DB
    App -->|"nearby restaurants"| Proxy
    Proxy -->|"tries each server in turn"| OSM
```

- **Live updates with a fallback.** The app subscribes to check-in changes through Supabase Realtime. It also refreshes every 10 seconds, because websockets can drop on a mobile connection.
- **Failover for restaurant data.** Public Overpass servers are often busy. If one is overloaded or unreachable, the proxy tries the next of three.
- **Sensible averages with little data.** The expected wait uses past check-ins from the same weekday and hour. If there are none, it falls back to that hour on any day, then to the restaurant's overall average.
- **Fewer requests.** Restaurants are only fetched again once the driver has moved 500 metres.

## Tech stack

- **App:** React Native 0.88, Expo SDK 58, Expo Router, TypeScript
- **Backend:** Supabase (Auth, PostgreSQL, Realtime)
- **Proxy:** Node.js, Express
- **Testing:** Jest, React Native Testing Library

## Running it

You need Node.js 22.13 or newer, a Supabase project and the Expo Go app.

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Create a `.env.local` file in the project folder:

   ```bash
   EXPO_PUBLIC_SUPABASE_URL=your-supabase-url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-publishable-key
   ```

3. Start the proxy server:

   ```bash
   node server/server.js
   ```

4. In a second terminal, start the app and scan the QR code with a phone on the same Wi-Fi:

   ```bash
   npx expo start
   ```

The app finds the proxy on the same computer. To use one hosted elsewhere, set `EXPO_PUBLIC_SERVER_URL`.

### Database

The app expects these in Supabase:

| Name | Type | Columns used |
| --- | --- | --- |
| `drivers` | table | `id`, `user_id`, `name` |
| `check_ins` | table | `id`, `driver_id`, `restaurant_id`, `restaurant_name`, `restaurant_lat`, `restaurant_lon`, `check_in_time`, `check_out_time`, `status` |
| `restaurant_waiting_stats` | view | `restaurant_id`, `waiting_count` |
| `restaurant_avg_wait_times` | view | `restaurant_id`, `avg_wait_minutes` |

For instant updates, turn on Realtime for `check_ins`. Without it, counts still refresh every 10 seconds.

## Tests

```bash
npm test
npm run typecheck
```

The 56 tests cover sign-in and sign-up, check-in, live updates, wait-time calculations, restaurant data and proxy failover.

## Project structure

```
app/          Screens and navigation
components/   Shared UI
hooks/        Check-in, restaurant and live update logic
lib/          Supabase client, data services and calculations
provider/     Sign-in and location state
server/       Overpass proxy
__tests__/    Tests
```

## Limitations and next steps

- Wait times depend on drivers checking in and out, so restaurants with few check-ins have less reliable averages.
- The search covers places tagged as restaurants in OpenStreetMap, so it misses fast food outlets and cafes.
- Checking in and out could happen automatically, using the driver's location.
- The database schema should be added to the repo as migrations.
