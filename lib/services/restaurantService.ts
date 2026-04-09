import { getServerBaseUrl } from "@/lib/api";
import { supabase } from "@/lib/supabase";

export type Restaurant = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  cuisine?: string;
  tags?: any;
  waitingCount?: number;
  avgWaitMinutes?: number;
};

export type RestaurantStats = {
  [restaurantId: number]: {
    waitingCount: number;
    avgWaitMinutes: number;
  };
};

export type HourlyWaitStat = {
  hour: number;
  avgWaitMinutes: number;
  sampleSize: number;
};

export type RestaurantDetailAnalytics = {
  waitingCount: number;
  avgWaitMinutes: number;
  hourlyWaitByHour: HourlyWaitStat[];
  currentHourHistoricalAverage: number;
  currentHourSampleSize: number;
  currentHourHistoricalBasis: "sameWeekday" | "sameHourAnyDay" | "overallRestaurant" | "none";
};

const SERVER_URL = getServerBaseUrl();

/**
 * Extract coordinates from an OSM element (node, way, or relation)
 */
const extractCoordinates = (element: any): { lat: number; lon: number } | null => {
  // Handle nodes (have direct lat/lon)
  if (element.lat && element.lon) {
    return { lat: element.lat, lon: element.lon };
  }

  // Handle ways/relations (have geometry array)
  if (element.geometry && element.geometry.length > 0) {
    // Use the center of the bounds if available, otherwise use first point
    if (element.bounds) {
      return {
        lat: (element.bounds.minlat + element.bounds.maxlat) / 2,
        lon: (element.bounds.minlon + element.bounds.maxlon) / 2,
      };
    }
    return {
      lat: element.geometry[0].lat,
      lon: element.geometry[0].lon,
    };
  }

  return null;
};

/**
 * Parse Overpass API response and convert to Restaurant objects
 */
const parseRestaurants = (data: any): Restaurant[] => {
  return (data.elements || [])
    .map((element: any) => {
      const coordinates = extractCoordinates(element);

      if (!coordinates) return null;

      return {
        id: element.id,
        name: element.tags?.name || "Unnamed Restaurant",
        latitude: coordinates.lat,
        longitude: coordinates.lon,
        cuisine: element.tags?.cuisine,
        tags: element.tags || {},
      };
    })
    .filter((element: any) => element !== null);
};

/**
 * Fetch restaurants from Overpass API based on geographic bounds
 */
export const fetchRestaurantsFromOverpass = async (
  latitude: number,
  longitude: number
): Promise<Restaurant[]> => {
  const latDelta = 0.009;
  const lonDelta = 0.009;

  const south = latitude - latDelta;
  const west = longitude - lonDelta;
  const north = latitude + latDelta;
  const east = longitude + lonDelta;

  // Overpass QL query for restaurants
  const query = `[out:json];
(
  node["amenity"="restaurant"](${south},${west},${north},${east});
  way["amenity"="restaurant"](${south},${west},${north},${east});
  relation["amenity"="restaurant"](${south},${west},${north},${east});
);
out geom;`;

  const response = await fetch(`${SERVER_URL}/overpass`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }

  const data = await response.json();
  return parseRestaurants(data);
};

/**
 * Fetch restaurant stats (waiting counts and average wait times)
 */
export const fetchRestaurantStats = async (
  restaurantIds: number[]
): Promise<RestaurantStats> => {
  if (restaurantIds.length === 0) return {};

  try {
    // Fetch waiting counts
    const { data: waitingData } = await supabase
      .from("restaurant_waiting_stats")
      .select("*")
      .in("restaurant_id", restaurantIds);

    // Fetch average wait times
    const { data: avgData } = await supabase
      .from("restaurant_avg_wait_times")
      .select("*")
      .in("restaurant_id", restaurantIds);

    const stats: RestaurantStats = {};
    restaurantIds.forEach((id) => {
      const waiting = waitingData?.find((w) => w.restaurant_id === id);
      const avg = avgData?.find((a) => a.restaurant_id === id);
      stats[id] = {
        waitingCount: waiting?.waiting_count || 0,
        avgWaitMinutes: avg?.avg_wait_minutes || 0,
      };
    });

    return stats;
  } catch (err) {
    console.error("Error fetching restaurant stats:", err);
    return {};
  }
};

const getWaitMinutes = (checkInTime: string, checkOutTime?: string | null): number | null => {
  if (!checkOutTime) return null;

  const inDate = new Date(checkInTime);
  const outDate = new Date(checkOutTime);

  if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime())) {
    return null;
  }

  const diffMinutes = (outDate.getTime() - inDate.getTime()) / 60000;
  if (diffMinutes <= 0) return null;

  return diffMinutes;
};

/**
 * Fetch detailed analytics for one restaurant.
 * - Current waiting drivers and average wait (existing live stats)
 * - Hourly average wait profile across the day (all historical completed check-ins)
 * - Current hour average wait for the same weekday based on previous data
 */
export const fetchRestaurantDetailAnalytics = async (
  restaurantId: number
): Promise<RestaurantDetailAnalytics> => {
  try {
    const [{ data: waiting }, { data: avg }, { data: checkIns, error: checkInsError }] = await Promise.all([
      supabase
        .from("restaurant_waiting_stats")
        .select("waiting_count")
        .eq("restaurant_id", restaurantId)
        .maybeSingle(),
      supabase
        .from("restaurant_avg_wait_times")
        .select("avg_wait_minutes")
        .eq("restaurant_id", restaurantId)
        .maybeSingle(),
      supabase
        .from("check_ins")
        .select("check_in_time, check_out_time")
        .eq("restaurant_id", restaurantId)
        .eq("status", "completed")
        .not("check_out_time", "is", null)
        .order("check_in_time", { ascending: false })
        .limit(1000),
    ]);

    if (checkInsError) {
      throw checkInsError;
    }

    const now = new Date();
    const currentHour = now.getHours();
    const currentWeekday = now.getDay();
    const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

    const hourlyTotals = Array.from({ length: 24 }, () => 0);
    const hourlyCounts = Array.from({ length: 24 }, () => 0);

    let currentHourSameWeekdayTotal = 0;
    let currentHourSameWeekdayCount = 0;
    let currentHourAnyDayTotal = 0;
    let currentHourAnyDayCount = 0;

    for (const checkIn of checkIns || []) {
      const inDate = new Date(checkIn.check_in_time);
      if (Number.isNaN(inDate.getTime())) continue;

      const waitMinutes = getWaitMinutes(checkIn.check_in_time, checkIn.check_out_time);
      if (waitMinutes === null) continue;

      const hour = inDate.getHours();
      hourlyTotals[hour] += waitMinutes;
      hourlyCounts[hour] += 1;

      const checkInDayKey = `${inDate.getFullYear()}-${inDate.getMonth()}-${inDate.getDate()}`;
      const isPreviousDay = checkInDayKey !== todayKey;
      if (!isPreviousDay) continue;

      if (hour === currentHour) {
        currentHourAnyDayTotal += waitMinutes;
        currentHourAnyDayCount += 1;
      }

      if (hour === currentHour && inDate.getDay() === currentWeekday) {
        currentHourSameWeekdayTotal += waitMinutes;
        currentHourSameWeekdayCount += 1;
      }
    }

    const hourlyWaitByHour: HourlyWaitStat[] = Array.from({ length: 24 }, (_, hour) => {
      const sampleSize = hourlyCounts[hour];
      return {
        hour,
        sampleSize,
        avgWaitMinutes: sampleSize > 0 ? hourlyTotals[hour] / sampleSize : 0,
      };
    });

    let currentHourHistoricalAverage = 0;
    let currentHourSampleSize = 0;
    let currentHourHistoricalBasis: RestaurantDetailAnalytics["currentHourHistoricalBasis"] = "none";

    if (currentHourSameWeekdayCount > 0) {
      currentHourHistoricalAverage = currentHourSameWeekdayTotal / currentHourSameWeekdayCount;
      currentHourSampleSize = currentHourSameWeekdayCount;
      currentHourHistoricalBasis = "sameWeekday";
    } else if (currentHourAnyDayCount > 0) {
      currentHourHistoricalAverage = currentHourAnyDayTotal / currentHourAnyDayCount;
      currentHourSampleSize = currentHourAnyDayCount;
      currentHourHistoricalBasis = "sameHourAnyDay";
    } else if ((avg?.avg_wait_minutes || 0) > 0) {
      currentHourHistoricalAverage = avg?.avg_wait_minutes || 0;
      currentHourSampleSize = hourlyCounts.reduce((sum, count) => sum + count, 0);
      currentHourHistoricalBasis = "overallRestaurant";
    }

    return {
      waitingCount: waiting?.waiting_count || 0,
      avgWaitMinutes: avg?.avg_wait_minutes || 0,
      hourlyWaitByHour,
      currentHourHistoricalAverage,
      currentHourSampleSize,
      currentHourHistoricalBasis,
    };
  } catch (err) {
    console.error("Error fetching restaurant detail analytics:", err);
    return {
      waitingCount: 0,
      avgWaitMinutes: 0,
      hourlyWaitByHour: Array.from({ length: 24 }, (_, hour) => ({
        hour,
        avgWaitMinutes: 0,
        sampleSize: 0,
      })),
      currentHourHistoricalAverage: 0,
      currentHourSampleSize: 0,
      currentHourHistoricalBasis: "none",
    };
  }
};

/**
 * Create a check-in record for a driver at a restaurant
 */
export const createCheckIn = async (
  driverId: string,
  restaurant: Restaurant
) => {
  const { data, error } = await supabase
    .from("check_ins")
    .insert([
      {
        driver_id: driverId,
        restaurant_id: restaurant.id,
        restaurant_name: restaurant.name,
        restaurant_lat: restaurant.latitude,
        restaurant_lon: restaurant.longitude,
        status: "waiting",
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
};

/**
 * Check out from current restaurant
 */
export const checkOut = async (checkInId: string) => {
  const { error } = await supabase
    .from("check_ins")
    .update({
      check_out_time: new Date().toISOString(),
      status: "completed",
    })
    .eq("id", checkInId);

  if (error) throw error;
};
