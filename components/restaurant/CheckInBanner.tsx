import { type CheckIn } from "@/lib/services/driverService";
import React from "react";
import { Button, StyleSheet, Text, View } from "react-native";

interface CheckInBannerProps {
  checkIn: CheckIn | null;
  onCheckOut: () => void;
}

export const CheckInBanner: React.FC<CheckInBannerProps> = ({ checkIn, onCheckOut }) => {
  if (!checkIn) return null;

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>✓ Checked in at {checkIn.restaurant_name}</Text>
      <Button title="Check Out" onPress={onCheckOut} color="#fff" />
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  text: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
    flex: 1,
  },
});
