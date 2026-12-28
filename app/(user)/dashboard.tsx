import { useRestaurants } from "@/hooks/useRestaurants";
import { useRef } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Text, TouchableOpacity, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { useLocation } from "../../provider/locationProvider";

export default function Dashboard() {
  const { location } = useLocation();
  const { restaurants, loading, error, retry } = useRestaurants();
  const mapRef = useRef<MapView>(null);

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
    await retry();
  };

  const openRestaurantDirections = async (restaurant: {
    name: string;
    latitude: number;
    longitude: number;
  }) => {
    const destination = `${restaurant.latitude},${restaurant.longitude}`;
    const origin = location
      ? `${location.coords.latitude},${location.coords.longitude}`
      : null;

    const url =
      Platform.OS === "ios"
        ? `http://maps.apple.com/?${origin ? `saddr=${origin}&` : ""}daddr=${destination}&dirflg=d`
        : `https://www.google.com/maps/dir/?api=1${origin ? `&origin=${origin}` : ""}&destination=${destination}&travelmode=driving`;

    try {
      const canOpen = await Linking.canOpenURL(url);
      if (!canOpen) {
        throw new Error("Unable to open maps app");
      }

      await Linking.openURL(url);
    } catch {
      Alert.alert(
        "Navigation unavailable",
        `Unable to open directions for ${restaurant.name}.`
      );
    }
  };

  const handleRestaurantPinPress = (restaurant: {
    name: string;
    latitude: number;
    longitude: number;
  }) => {
    Alert.alert(
      restaurant.name,
      "Do you want to open directions to this restaurant?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Navigate",
          onPress: () => openRestaurantDirections(restaurant),
        },
      ]
    );
  };

  if (!location) return <View style={{ flex: 1 }} />;

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        userInterfaceStyle="light"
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
              latitude: restaurant.latitude,
              longitude: restaurant.longitude,
            }}
            title={restaurant.name || "Restaurant"}
            pinColor="red"
            onPress={() => handleRestaurantPinPress(restaurant)}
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