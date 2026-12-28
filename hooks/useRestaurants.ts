import { useCheckInUpdates } from "@/hooks/useCheckInUpdates";
import {
    fetchRestaurantsFromOverpass,
    fetchRestaurantStats,
    type Restaurant,
    type RestaurantStats,
} from "@/lib/services/restaurantService";
import { calculateDistance } from "@/lib/utils/distance";
import { useLocation } from "@/provider/locationProvider";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

interface LocationCoords {
  latitude: number;
  longitude: number;
}

interface RestaurantsStore {
  restaurants: Restaurant[];
  loading: boolean;
  error: string | null;
  restaurantStats: RestaurantStats;
  lastFetchLocation: LocationCoords | null;
}

interface RestaurantsContextType {
  restaurants: Restaurant[];
  restaurantIds: number[];
  loading: boolean;
  error: string | null;
  restaurantStats: RestaurantStats;
  retry: () => Promise<void>;
  setRestaurantStats: (nextStats: RestaurantStats) => void;
}

const FETCH_DISTANCE_THRESHOLD_KM = 0.5;

const initialStore: RestaurantsStore = {
  restaurants: [],
  loading: false,
  error: null,
  restaurantStats: {},
  lastFetchLocation: null,
};

const RestaurantsContext = createContext<RestaurantsContextType | null>(null);

const shouldFetchForLocation = (
  lastFetchLocation: LocationCoords | null,
  latitude: number,
  longitude: number
) => {
  if (!lastFetchLocation) return true;

  const movedDistance = calculateDistance(
    lastFetchLocation.latitude,
    lastFetchLocation.longitude,
    latitude,
    longitude
  );

  return movedDistance >= FETCH_DISTANCE_THRESHOLD_KM;
};

/**
 * Hook to manage restaurant fetching and state based on user location
 */
export const RestaurantsProvider = ({ children }: { children: React.ReactNode }) => {
  const { location } = useLocation();
  const [store, setStore] = useState<RestaurantsStore>(initialStore);
  const fetchPromiseRef = useRef<Promise<void> | null>(null);
  const lastFetchLocationRef = useRef<LocationCoords | null>(null);

  const updateStore = useCallback((updates: Partial<RestaurantsStore>) => {
    setStore((prev) => ({ ...prev, ...updates }));
  }, []);

  const fetchAndProcessRestaurants = useCallback(async (
    latitude: number,
    longitude: number,
    forceRefresh = false
  ) => {
    if (!forceRefresh && !shouldFetchForLocation(lastFetchLocationRef.current, latitude, longitude)) {
      return;
    }

    if (fetchPromiseRef.current) {
      return fetchPromiseRef.current;
    }

    updateStore({ loading: true, error: null });

    const currentFetchPromise = (async () => {
      try {
        const restaurantList = await fetchRestaurantsFromOverpass(latitude, longitude);
        const ids = restaurantList.map((restaurant) => restaurant.id);
        const stats = await fetchRestaurantStats(ids);

        updateStore({
          restaurants: restaurantList,
          restaurantStats: stats,
          lastFetchLocation: { latitude, longitude },
        });
        lastFetchLocationRef.current = { latitude, longitude };
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to fetch restaurants";
        updateStore({ error: errorMessage });
      } finally {
        updateStore({ loading: false });
        fetchPromiseRef.current = null;
      }
    })();

    fetchPromiseRef.current = currentFetchPromise;
    return currentFetchPromise;
  }, [updateStore]);

  // Trigger fetch when location changes (but only if moved more than 0.5 km)
  useEffect(() => {
    if (!location) return;

    const { latitude, longitude } = location.coords;
    fetchAndProcessRestaurants(latitude, longitude);
  }, [location, fetchAndProcessRestaurants]);

  const retry = useCallback(async () => {
    if (!location) return;
    const { latitude, longitude } = location.coords;
    await fetchAndProcessRestaurants(latitude, longitude, true);
  }, [fetchAndProcessRestaurants, location]);

  const setRestaurantStats = useCallback((nextStats: RestaurantStats) => {
    updateStore({ restaurantStats: nextStats });
  }, [updateStore]);

  // Keep driver counts and average waits live while restaurants are loaded.
  const refreshStats = useCallback(async () => {
    const ids = store.restaurants.map((restaurant) => restaurant.id);
    const stats = await fetchRestaurantStats(ids);

    // An empty result means the request failed, so keep showing the last known stats.
    if (Object.keys(stats).length > 0) {
      updateStore({ restaurantStats: stats });
    }
  }, [store.restaurants, updateStore]);

  useCheckInUpdates(refreshStats, store.restaurants.length > 0);

  const value = useMemo<RestaurantsContextType>(() => {
    const restaurantIds = store.restaurants.map((restaurant) => restaurant.id);

    return {
      restaurants: store.restaurants,
      restaurantIds,
      loading: store.loading,
      error: store.error,
      restaurantStats: store.restaurantStats,
      retry,
      setRestaurantStats,
    };
  }, [retry, setRestaurantStats, store]);

  return React.createElement(RestaurantsContext.Provider, { value }, children);
};

export const useRestaurants = () => {
  const context = useContext(RestaurantsContext);

  if (!context) {
    throw new Error("useRestaurants must be used within RestaurantsProvider");
  }

  return context;
};
