import { CheckInBanner } from "@/components/restaurant/CheckInBanner";
import { RestaurantCard } from "@/components/restaurant/RestaurantCard";
import {
    EmptyState,
    ErrorState,
    LoadingState,
    LocationLoadingState,
} from "@/components/restaurant/StateComponents";
import { useDriverCheckIn } from "@/hooks/useDriverCheckIn";
import { useRestaurants } from "@/hooks/useRestaurants";
import { useLocation } from "@/provider/locationProvider";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, FlatList, StyleSheet, Text, View } from "react-native";

export default function Restaurants() {
  const router = useRouter();
  const { location } = useLocation();
  const { restaurants, loading, error, restaurantStats, retry } =
    useRestaurants();
  const { driverId, currentCheckIn, checkIn, checkOut } = useDriverCheckIn();
  const [selectedRestaurant, setSelectedRestaurant] = useState<number | null>(null);

  // Handle check-in with business logic
  const handleCheckIn = async (restaurantId: number) => {
    const restaurant = restaurants.find((r) => r.id === restaurantId);
    if (!restaurant) return;

    if (!driverId) {
      Alert.alert("Error", "Driver profile not found. Please sign out and sign back in.");
      return;
    }

    // If already checked in somewhere
    if (currentCheckIn) {
      // Different restaurant
      if (currentCheckIn.restaurant_id !== restaurantId) {
        Alert.alert(
          "Already Checked In",
          `You're checked in at ${currentCheckIn.restaurant_name}. Check out first?`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Check Out",
              onPress: async () => {
                try {
                  await checkOut();
                  await checkIn(restaurant);
                  Alert.alert("Success", `Checked in at ${restaurant.name}!`);
                } catch (err) {
                  Alert.alert("Error", "Failed to switch restaurants. Please try again.");
                }
              },
            },
          ]
        );
        return;
      } else {
        // Same restaurant - offer to check out
        Alert.alert(
          "Check Out",
          `Check out from ${restaurant.name}?`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Check Out",
              onPress: async () => {
                try {
                  await checkOut();
                } catch (err) {
                  Alert.alert("Error", "Failed to check out. Please try again.");
                }
              },
            },
          ]
        );
        return;
      }
    }

    // Perform check-in
    try {
      await checkIn(restaurant);
      Alert.alert("Success", `Checked in at ${restaurant.name}!`);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      Alert.alert("Error", `Failed to check in. Error: ${errorMsg}`);
    }
  };

  // Handle check-out
  const handleCheckOut = async () => {
    try {
      await checkOut();
      Alert.alert("Success", `Checked out!`);
    } catch (err) {
      Alert.alert("Error", "Failed to check out. Please try again.");
    }
  };

  // Render states
  if (!location) {
    return <LocationLoadingState />;
  }

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={retry} />;
  }

  if (restaurants.length === 0) {
    return <EmptyState />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nearby Restaurants ({restaurants.length})</Text>

      <CheckInBanner checkIn={currentCheckIn} onCheckOut={handleCheckOut} />

      <FlatList
        data={restaurants}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const stats = restaurantStats[item.id];
          const isSelected = selectedRestaurant === item.id;
          const isCheckedInHere = currentCheckIn?.restaurant_id === item.id;

          return (
            <RestaurantCard
              restaurant={item}
              isSelected={isSelected}
              isCheckedIn={isCheckedInHere}
              stats={stats}
              onPress={() =>
                setSelectedRestaurant(isSelected ? null : item.id)
              }
              onViewDetails={() => {
                router.push({
                  pathname: "/(user)/restaurant/[id]",
                  params: { id: item.id.toString(), name: item.name },
                });
              }}
              onCheckIn={() => handleCheckIn(item.id)}
              onCheckOut={handleCheckOut}
            />
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: "#F4F7FB",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#102A43",
    marginBottom: 10,
  },
});