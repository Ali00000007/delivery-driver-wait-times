import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { getServerBaseUrl } from "../../lib/api";
import { useLocation } from "../../provider/locationProvider";

interface Restaurant {
  id: number;
  lat: number;
  lon: number;
  tags?: {
    name?: string;
  };
}
  
const SERVER_URL = getServerBaseUrl();

export default function Dashboard() {
  const { location } = useLocation();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastFetchLocationRef = useRef<{ lat: number; lon: number } | null>(null);
  const mapRef = useRef<MapView>(null);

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
        const { latitude, longitude } = location.coords;
        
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
                  lat,
                  lon,
                  tags: element.tags || {},
                }
              : null;
          })
          .filter((element: any) => element !== null);

        setRestaurants(restaurantList);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to fetch restaurants";
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, [location]);

  const handleRecenter = () => {
    if (location && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 500);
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
                lat,
                lon,
                tags: element.tags || {},
              }
            : null;
        })
        .filter((element: any) => element !== null);

      setRestaurants(restaurantList);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch restaurants";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!location) return <View style={{ flex: 1 }} />;

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        initialRegion={{
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        {/* User location marker */}
        <Marker
          coordinate={{
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          }}
          title="You"
          pinColor="blue"
        />

        {/* Restaurant markers */}
        {restaurants.map((restaurant) => (
          <Marker
            key={restaurant.id}
            coordinate={{
              latitude: restaurant.lat,
              longitude: restaurant.lon,
            }}
            title={restaurant.tags?.name || "Restaurant"}
            pinColor="red"
          />
        ))}
      </MapView>

      {/* Loading/Error overlay */}
      {loading && (
        <View
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: [{ translateX: -25 }, { translateY: -25 }],
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            padding: 20,
            borderRadius: 10,
          }}
        >
          <ActivityIndicator size="large" color="#fff" />
          <Text style={{ color: "#fff", marginTop: 10, textAlign: "center" }}>
            Loading restaurants...
          </Text>
        </View>
      )}

      {error && (
        <View
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            right: 10,
            backgroundColor: "#ff6b6b",
            padding: 10,
            borderRadius: 5,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 12, marginBottom: 8 }}>Error: {error}</Text>
          <TouchableOpacity
            onPress={handleRetry}
            style={{
              backgroundColor: "#fff",
              padding: 8,
              borderRadius: 4,
              alignItems: "center",
            }}
          >
            <Text style={{ color: "#ff6b6b", fontWeight: "bold", fontSize: 12 }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <Text
        style={{
          position: "absolute",
          bottom: 10,
          left: 10,
          backgroundColor: "rgba(0, 0, 0, 0.6)",
          color: "#fff",
          padding: 8,
          borderRadius: 5,
          fontSize: 12,
        }}
      >
        Restaurants: {restaurants.length}
      </Text>

      {/* Recenter button */}
      <TouchableOpacity
        onPress={handleRecenter}
        style={{
          position: "absolute",
          bottom: 10,
          right: 10,
          backgroundColor: "#007AFF",
          width: 50,
          height: 50,
          borderRadius: 25,
          justifyContent: "center",
          alignItems: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
          elevation: 5,
        }}
      >
        <Text style={{ color: "#fff", fontSize: 20, fontWeight: "bold" }}>⊙</Text>
      </TouchableOpacity>
    </View>
  );
}