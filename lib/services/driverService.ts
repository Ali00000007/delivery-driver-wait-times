import { supabase } from "@/lib/supabase";

export type CheckIn = {
  id: string;
  driver_id: string;
  restaurant_id: number;
  restaurant_name: string;
  restaurant_lat: number;
  restaurant_lon: number;
  check_in_time: string;
  check_out_time?: string;
  status: "waiting" | "completed";
};

/**
 * Get driver ID from authenticated user
 */
export const getDriverId = async (): Promise<string | null> => {
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      console.log("No authenticated user");
      return null;
    }

    const { data: driver, error } = await supabase
      .from("drivers")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (error) {
      console.error("Error fetching driver:", error);
      return null;
    }

    return driver?.id || null;
  } catch (err) {
    console.error("Error in getDriverId:", err);
    return null;
  }
};

/**
 * Load current active check-in for a driver
 */
export const loadCurrentCheckIn = async (driverId: string): Promise<CheckIn | null> => {
  const { data, error } = await supabase
    .from("check_ins")
    .select("*")
    .eq("driver_id", driverId)
    .eq("status", "waiting")
    .is("check_out_time", null)
    .order("check_in_time", { ascending: false })
    .limit(1)
    .single();

  if (!error && data) {
    return data;
  }
  return null;
};
