import {
    fetchRestaurantsFromOverpass,
    fetchRestaurantStats,
    type Restaurant,
    type RestaurantStats,
} from "@/lib/services/restaurantService";
import { calculateDistance } from "@/lib/utils/distance";
import { useLocation } from "@/provider/locationProvider";
import { useEffect, useRef, useState } from "react";

interface LocationCoords {
  latitude: number;
  longitude: number;
}

/**
 * Hook to manage restaurant fetching and state based on user location
 */
export const useRestaurants = () => {
  const { location } = useLocation();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [restaurantStats, setRestaurantStats] = useState<RestaurantStats>({});
  const lastFetchLocationRef = useRef<LocationCoords | null>(null);
  const restaurantIdsRef = useRef<number[]>([]);

  const fetchAndProcessRestaurants = async (latitude: number, longitude: number) => {
    setLoading(true);
    setError(null);

    try {
      // Fetch restaurants from Overpass API
      const restaurantList = await fetchRestaurantsFromOverpass(latitude, longitude);
      setRestaurants(restaurantList);

      // Fetch stats for these restaurants
      const ids = restaurantList.map((r) => r.id);
      const stats = await fetchRestaurantStats(ids);
      setRestaurantStats(stats);
      restaurantIdsRef.current = ids;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch restaurants";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Trigger fetch when location changes (but only if moved more than 0.5 km)
  useEffect(() => {
    if (!location) return;

    const { latitude, longitude } = location.coords;

    // Only fetch if location has moved more than 0.5 km
    if (
      lastFetchLocationRef.current &&
      calculateDistance(
        lastFetchLocationRef.current.latitude,
        lastFetchLocationRef.current.longitude,
        latitude,
        longitude
      ) < 0.5
    ) {
      return;
    }

    lastFetchLocationRef.current = { latitude, longitude };
    fetchAndProcessRestaurants(latitude, longitude);
  }, [location]);

  const retry = async () => {
    if (!location) return;
    const { latitude, longitude } = location.coords;
    await fetchAndProcessRestaurants(latitude, longitude);
  };

  return {
    restaurants,
    restaurantIds: restaurantIdsRef.current,
    loading,
    error,
    restaurantStats,
    retry,
    setRestaurantStats,
  };
};
