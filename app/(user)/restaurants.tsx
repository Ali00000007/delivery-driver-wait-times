import { supabase } from "@/lib/supabase";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { getServerBaseUrl } from "../../lib/api";
import { useLocation } from "../../provider/locationProvider";

type Restaurant = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  cuisine?: string;
  tags?: any;
  waitingCount?: number;
  avgWaitMinutes?: number;
};

type RestaurantStats = {
  [restaurantId: number]: {
    waitingCount: number;
    avgWaitMinutes: number;
  };
};

const SERVER_URL = getServerBaseUrl();

export default function Restaurants() {
  const { location } = useLocation();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [restaurantStats, setRestaurantStats] = useState<RestaurantStats>({});
  const [currentCheckIn, setCurrentCheckIn] = useState<any>(null);
  const [driverId, setDriverId] = useState<string | null>(null);
  const lastFetchLocationRef = useRef<{ lat: number; lon: number } | null>(null);
  const restaurantIds = useMemo(() => restaurants.map((r) => r.id), [restaurants]);
  const restaurantIdsRef = useRef<number[]>([]);

  // Helper function to calculate distance between two coordinates
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  };

  // Get driver profile (should already exist from AuthProvider)
  const getDriverId = async () => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user) {
        console.log('No authenticated user');
        return null;
      }

      const { data: driver, error } = await supabase
        .from('drivers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('Error fetching driver:', error);
        return null;
      }

      return driver?.id || null;
    } catch (err) {
      console.error('Error in getDriverId:', err);
      return null;
    }
  };

  // Fetch restaurant stats
  const fetchRestaurantStats = async (restaurantIds: number[]) => {
    try {
      // Fetch waiting counts
      const { data: waitingData } = await supabase
        .from('restaurant_waiting_stats')
        .select('*')
        .in('restaurant_id', restaurantIds);

      // Fetch average wait times
      const { data: avgData } = await supabase
        .from('restaurant_avg_wait_times')
        .select('*')
        .in('restaurant_id', restaurantIds);

      const stats: RestaurantStats = {};
      restaurantIds.forEach(id => {
        const waiting = waitingData?.find(w => w.restaurant_id === id);
        const avg = avgData?.find(a => a.restaurant_id === id);
        stats[id] = {
          waitingCount: waiting?.waiting_count || 0,
          avgWaitMinutes: avg?.avg_wait_minutes || 0,
        };
      });

      setRestaurantStats(stats);
    } catch (err) {
      console.error('Error fetching restaurant stats:', err);
    }
  };

  // Check for active check-in
  const loadCurrentCheckIn = async (dId: string) => {
    const { data, error } = await supabase
      .from('check_ins')
      .select('*')
      .eq('driver_id', dId)
      .eq('status', 'waiting')
      .is('check_out_time', null)
      .order('check_in_time', { ascending: false })
      .limit(1)
      .single();

    if (!error && data) {
      setCurrentCheckIn(data);
    }
  };

  // Initialize driver on mount
  useEffect(() => {
    const initDriver = async () => {
      const dId = await getDriverId();
      setDriverId(dId);
      if (dId) {
        await loadCurrentCheckIn(dId);
      }
    };
    initDriver();
  }, []);

  useEffect(() => {
    if (!location) return;

    const { latitude, longitude } = location.coords;

    // Only fetch if location has moved more than 0.5 km
    if (
      lastFetchLocationRef.current &&
      calculateDistance(
        lastFetchLocationRef.current.lat,
        lastFetchLocationRef.current.lon,
        latitude,
        longitude
      ) < 0.5
    ) {
      return;
    }

    lastFetchLocationRef.current = { lat: latitude, lon: longitude };

    const fetchRestaurants = async () => {
      setLoading(true);
      setError(null);

      try {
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
        
        // Process elements and extract coordinates
        const restaurantList: Restaurant[] = (data.elements || [])
          .map((element: any) => {
            let lat, lon;

            // Handle nodes (have direct lat/lon)
            if (element.lat && element.lon) {
              lat = element.lat;
              lon = element.lon;
            }
            // Handle ways/relations (have geometry array)
            else if (element.geometry && element.geometry.length > 0) {
              // Use the center of the bounds if available, otherwise use first point
              if (element.bounds) {
                lat = (element.bounds.minlat + element.bounds.maxlat) / 2;
                lon = (element.bounds.minlon + element.bounds.maxlon) / 2;
              } else {
                lat = element.geometry[0].lat;
                lon = element.geometry[0].lon;
              }
            }

            return lat && lon
              ? {
                  id: element.id,
                  name: element.tags?.name || "Unnamed Restaurant",
                  latitude: lat,
                  longitude: lon,
                  cuisine: element.tags?.cuisine,
                  tags: element.tags || {},
                }
              : null;
          })
          .filter((element: any) => element !== null);

        setRestaurants(restaurantList);
        setLoading(false);

        // Fetch stats for these restaurants
        const restaurantIds = restaurantList.map(r => r.id);
        await fetchRestaurantStats(restaurantIds);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to fetch restaurants";
        setError(errorMessage);
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, [location]);

  useEffect(() => {
    restaurantIdsRef.current = restaurantIds;
  }, [restaurantIds]);

  useEffect(() => {
    if (restaurantIds.length === 0) return;

    const refreshStats = async () => {
      const ids = restaurantIdsRef.current;
      if (ids.length === 0) return;
      await fetchRestaurantStats(ids);
      if (driverId) {
        await loadCurrentCheckIn(driverId);
      }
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
  }, [driverId, restaurantIds]);

  const handleCheckIn = async (restaurant: Restaurant) => {
    if (!driverId) {
      Alert.alert("Error", "Driver profile not found. Please sign out and sign back in.");
      return;
    }

    // If there's already an active check-in
    if (currentCheckIn) {
      // If checking in at a different restaurant, ask to check out first
      if (currentCheckIn.restaurant_id !== restaurant.id) {
        Alert.alert(
          "Already Checked In",
          `You're currently checked in at ${currentCheckIn.restaurant_name}. Check out first?`,
          [
            { text: "Cancel", style: "cancel" },
            { 
              text: "Check Out", 
              onPress: async () => {
                await handleCheckOut();
                // Then check in at new restaurant
                setTimeout(() => handleCheckIn(restaurant), 500);
              }
            }
          ]
        );
        return;
      }
      // If at same restaurant, offer to check out
      else {
        Alert.alert(
          "Check Out",
          `Check out from ${restaurant.name}?`,
          [
            { text: "Cancel", style: "cancel" },
            { text: "Check Out", onPress: handleCheckOut }
          ]
        );
        return;
      }
    }

    // Check in
    try {
      const { data, error } = await supabase
        .from('check_ins')
        .insert([{
          driver_id: driverId,
          restaurant_id: restaurant.id,
          restaurant_name: restaurant.name,
          restaurant_lat: restaurant.latitude,
          restaurant_lon: restaurant.longitude,
          status: 'waiting'
        }])
        .select()
        .single();

      if (error) throw error;

      setCurrentCheckIn(data);
      Alert.alert("Success", `Checked in at ${restaurant.name}!`);
      
      // Refresh stats
      await fetchRestaurantStats(restaurantIds);
    } catch (err) {
      console.error('Check-in error:', err);
      Alert.alert("Error", `Failed to check in. Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleCheckOut = async () => {
    if (!currentCheckIn) return;

    try {
      const { error } = await supabase
        .from('check_ins')
        .update({
          check_out_time: new Date().toISOString(),
          status: 'completed'
        })
        .eq('id', currentCheckIn.id);

      if (error) throw error;

      Alert.alert("Success", `Checked out from ${currentCheckIn.restaurant_name}!`);
      setCurrentCheckIn(null);
      
      // Refresh stats
      await fetchRestaurantStats(restaurantIds);
    } catch (err) {
      console.error('Check-out error:', err);
      Alert.alert("Error", "Failed to check out. Please try again.");
    }
  };

  const handleRetry = async () => {
    if (!location) return;

    setLoading(true);
    setError(null);

    try {
      const { latitude, longitude } = location.coords;

      const latDelta = 0.009;
      const lonDelta = 0.009;

      const south = latitude - latDelta;
      const west = longitude - lonDelta;
      const north = latitude + latDelta;
      const east = longitude + lonDelta;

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

      const restaurantList: Restaurant[] = (data.elements || [])
        .map((element: any) => {
          let lat, lon;

          if (element.lat && element.lon) {
            lat = element.lat;
            lon = element.lon;
          }
          else if (element.geometry && element.geometry.length > 0) {
            if (element.bounds) {
              lat = (element.bounds.minlat + element.bounds.maxlat) / 2;
              lon = (element.bounds.minlon + element.bounds.maxlon) / 2;
            } else {
              lat = element.geometry[0].lat;
              lon = element.geometry[0].lon;
            }
          }

          return lat && lon
            ? {
                id: element.id,
                name: element.tags?.name || "Unnamed Restaurant",
                latitude: lat,
                longitude: lon,
                cuisine: element.tags?.cuisine,
                tags: element.tags || {},
              }
            : null;
        })
        .filter((element: any) => element !== null);

      setRestaurants(restaurantList);
      setLoading(false);

      const restaurantIds = restaurantList.map(r => r.id);
      await fetchRestaurantStats(restaurantIds);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch restaurants";
      setError(errorMessage);
      setLoading(false);
    }
  };

  if (!location) {
    return (
      <View style={styles.center}>
        <Text>Loading location...</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading restaurants...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "red", marginBottom: 16, textAlign: "center" }}>Error: {error}</Text>
        <Button title="Retry" onPress={handleRetry} />
      </View>
    );
  }

  if (!loading && restaurants.length === 0) {
    return (
      <View style={styles.center}>
        <Text>No restaurants found nearby.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nearby Restaurants ({restaurants.length})</Text>
      
      {/* Current check-in banner */}
      {currentCheckIn && (
        <View style={styles.checkInBanner}>
          <Text style={styles.checkInText}>
            ✓ Checked in at {currentCheckIn.restaurant_name}
          </Text>
          <Button title="Check Out" onPress={handleCheckOut} />
        </View>
      )}

      <FlatList
        data={restaurants}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const stats = restaurantStats[item.id];
          const isCheckedInHere = currentCheckIn?.restaurant_id === item.id;

          return (
            <TouchableOpacity
              onPress={() =>
                setSelectedRestaurant(
                  selectedRestaurant?.id === item.id ? null : item
                )
              }
            >
              <View style={[styles.card, isCheckedInHere && styles.checkedInCard]}>
                <Text style={styles.name}>{item.name}</Text>
                {item.cuisine && (
                  <Text style={styles.cuisine}>Cuisine: {item.cuisine}</Text>
                )}
                
                {/* Restaurant stats */}
                {stats && (
                  <View style={styles.statsContainer}>
                    <Text style={styles.stats}>
                      🚗 {stats.waitingCount} waiting
                    </Text>
                    {stats.avgWaitMinutes > 0 && (
                      <Text style={styles.stats}>
                        ⏱️ ~{Math.round(stats.avgWaitMinutes)} min avg
                      </Text>
                    )}
                  </View>
                )}

                {/* Show Check In button only if this restaurant is selected */}
                {selectedRestaurant?.id === item.id && (
                  <View style={{ marginTop: 10 }}>
                    <Button
                      title={isCheckedInHere ? "Check Out" : "Check In"}
                      onPress={() => handleCheckIn(item)}
                      color={isCheckedInHere ? "#ff6b6b" : "#007AFF"}
                    />
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 10 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 20, fontWeight: "bold", marginBottom: 10 },
  checkInBanner: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  checkInText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
    flex: 1,
  },
  card: {
    padding: 15,
    marginVertical: 8,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
  },
  checkedInCard: {
    backgroundColor: "#e8f5e9",
    borderWidth: 2,
    borderColor: "#4CAF50",
  },
  name: { fontSize: 16, fontWeight: "bold" },
  cuisine: { fontSize: 14, color: "#666", marginTop: 4 },
  statsContainer: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  stats: {
    fontSize: 13,
    color: "#333",
    fontWeight: "500",
  },
});