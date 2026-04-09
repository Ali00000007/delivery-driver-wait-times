import { type Restaurant } from "@/lib/services/restaurantService";
import React from "react";
import { Button, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface RestaurantCardProps {
  restaurant: Restaurant;
  isSelected: boolean;
  isCheckedIn: boolean;
  stats?: { waitingCount: number; avgWaitMinutes: number };
  onPress: () => void;
  onViewDetails: () => void;
  onCheckIn: () => void;
  onCheckOut: () => void;
}

export const RestaurantCard: React.FC<RestaurantCardProps> = ({
  restaurant,
  isSelected,
  isCheckedIn,
  stats,
  onPress,
  onViewDetails,
  onCheckIn,
  onCheckOut,
}) => {
  const handleActionPress = () => {
    if (isCheckedIn) {
      onCheckOut();
    } else {
      onCheckIn();
    }
  };

  return (
    <TouchableOpacity onPress={onPress}>
      <View style={[styles.card, isCheckedIn && styles.checkedInCard]}>
        <Text style={styles.name}>{restaurant.name}</Text>

        {restaurant.cuisine && (
          <Text style={styles.cuisine}>Cuisine: {restaurant.cuisine}</Text>
        )}

        {/* Restaurant stats */}
        {stats && (
          <View style={styles.statsContainer}>
            <Text style={styles.stats}>🚗 {stats.waitingCount} waiting</Text>
            {stats.avgWaitMinutes > 0 && (
              <Text style={styles.stats}>
                ⏱️ ~{Math.round(stats.avgWaitMinutes)} min avg
              </Text>
            )}
          </View>
        )}

        {/* Show action button only if this restaurant is selected */}
        {isSelected && (
          <View style={{ marginTop: 10 }}>
            <Button
              title={isCheckedIn ? "Check Out" : "Check In"}
              onPress={handleActionPress}
              color={isCheckedIn ? "#ff6b6b" : "#007AFF"}
            />

            <View style={styles.detailsButtonWrap}>
              <Button title="View Details" onPress={onViewDetails} color="#0D47A1" />
            </View>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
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
  name: {
    fontSize: 16,
    fontWeight: "bold",
  },
  cuisine: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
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
  detailsButtonWrap: {
    marginTop: 8,
  },
});
