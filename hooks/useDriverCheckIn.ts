import {
    loadCurrentCheckIn as fetchCurrentCheckIn,
    getDriverId as fetchDriverId,
    type CheckIn,
} from "@/lib/services/driverService";
import {
    checkOut as checkOutAPI,
    createCheckIn as createCheckInAPI,
    type Restaurant,
} from "@/lib/services/restaurantService";
import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";

interface UseDriverCheckInReturn {
  driverId: string | null;
  currentCheckIn: CheckIn | null;
  isLoading: boolean;
  checkIn: (restaurant: Restaurant) => Promise<void>;
  checkOut: () => Promise<void>;
  refreshCheckIn: (driverId: string) => Promise<void>;
}

/**
 * Hook to manage driver check-in state and operations
 */
export const useDriverCheckIn = (): UseDriverCheckInReturn => {
  const [driverId, setDriverId] = useState<string | null>(null);
  const [currentCheckIn, setCurrentCheckIn] = useState<CheckIn | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Initialize driver on mount
  useEffect(() => {
    const initDriver = async () => {
      setIsLoading(true);
      try {
        const dId = await fetchDriverId();
        setDriverId(dId);
        if (dId) {
          const checkIn = await fetchCurrentCheckIn(dId);
          setCurrentCheckIn(checkIn);
        }
      } finally {
        setIsLoading(false);
      }
    };
    initDriver();
  }, []);

  // Set up realtime subscriptions
  useEffect(() => {
    if (!driverId) return;

    const refreshStats = async () => {
      const checkIn = await fetchCurrentCheckIn(driverId);
      setCurrentCheckIn(checkIn);
    };

    const channel = supabase
      .channel(`check-ins-realtime-${driverId ?? "guest"}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "check_ins",
        },
        refreshStats
      )
      .subscribe();

    // Fallback polling for mobile clients where websocket realtime can be unreliable.
    const pollId = setInterval(() => {
      refreshStats();
    }, 5000);

    return () => {
      clearInterval(pollId);
      supabase.removeChannel(channel);
    };
  }, [driverId]);

  const checkIn = async (restaurant: Restaurant) => {
    if (!driverId) {
      throw new Error("Driver profile not found");
    }

    setIsLoading(true);
    try {
      const checkInData = await createCheckInAPI(driverId, restaurant);
      setCurrentCheckIn(checkInData);
    } finally {
      setIsLoading(false);
    }
  };

  const checkOut = async () => {
    if (!currentCheckIn) return;

    setIsLoading(true);
    try {
      await checkOutAPI(currentCheckIn.id);
      setCurrentCheckIn(null);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshCheckIn = async (dId: string) => {
    const checkIn = await fetchCurrentCheckIn(dId);
    setCurrentCheckIn(checkIn);
  };

  return {
    driverId,
    currentCheckIn,
    isLoading,
    checkIn,
    checkOut,
    refreshCheckIn,
  };
};
