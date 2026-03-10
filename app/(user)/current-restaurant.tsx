import { useDriverCheckIn } from "@/hooks/useDriverCheckIn";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

const formatElapsedTime = (checkInTime: string, now: number) => {
  const startedAt = new Date(checkInTime).getTime();

  if (Number.isNaN(startedAt)) {
    return "Unavailable";
  }

  const elapsedSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }

  return `${seconds}s`;
};

const formatCheckInTime = (checkInTime: string) => {
  const date = new Date(checkInTime);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return date.toLocaleString();
};

export default function CurrentRestaurantScreen() {
  const { currentCheckIn, checkOut, isLoading } = useDriverCheckIn([]);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!currentCheckIn) return;

    const intervalId = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [currentCheckIn]);

  const handleCheckOut = async () => {
    await checkOut();
  };

  if (isLoading && !currentCheckIn) {
    return (
      <View style={styles.centeredState}>
        <ActivityIndicator size="large" color="#1E88E5" />
        <Text style={styles.stateTitle}>Loading your current stop</Text>
      </View>
    );
  }

  if (!currentCheckIn) {
    return (
      <View style={styles.centeredState}>
        <Text style={styles.stateTitle}>You are not checked in</Text>
        <Text style={styles.stateText}>
          Check in from the restaurants screen to start tracking your wait time.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>Current restaurant</Text>
        <Text style={styles.restaurantName}>{currentCheckIn.restaurant_name}</Text>

        <View style={styles.metricBlock}>
          <Text style={styles.metricLabel}>Waiting for</Text>
          <Text style={styles.metricValue}>
            {formatElapsedTime(currentCheckIn.check_in_time, now)}
          </Text>
        </View>

        <View style={styles.detailsRow}>
          <Text style={styles.detailsLabel}>Checked in at</Text>
          <Text style={styles.detailsValue}>{formatCheckInTime(currentCheckIn.check_in_time)}</Text>
        </View>

        <View style={styles.detailsRow}>
          <Text style={styles.detailsLabel}>Status</Text>
          <Text style={styles.statusPill}>{currentCheckIn.status}</Text>
        </View>

        <Pressable
          onPress={handleCheckOut}
          disabled={isLoading}
          style={({ pressed }) => [
            styles.button,
            pressed && !isLoading ? styles.buttonPressed : null,
            isLoading ? styles.buttonDisabled : null,
          ]}
        >
          <Text style={styles.buttonText}>{isLoading ? "Checking out..." : "Check Out"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
    backgroundColor: "#F4F7FB",
  },
  centeredState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#F4F7FB",
  },
  stateTitle: {
    marginTop: 16,
    fontSize: 24,
    fontWeight: "700",
    color: "#102A43",
    textAlign: "center",
  },
  stateText: {
    marginTop: 10,
    fontSize: 16,
    lineHeight: 24,
    color: "#486581",
    textAlign: "center",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    shadowColor: "#102A43",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 4,
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#1E88E5",
  },
  restaurantName: {
    marginTop: 12,
    fontSize: 30,
    fontWeight: "800",
    color: "#102A43",
  },
  metricBlock: {
    marginTop: 28,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: "#E3F2FD",
  },
  metricLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#486581",
  },
  metricValue: {
    marginTop: 8,
    fontSize: 36,
    fontWeight: "800",
    color: "#0D47A1",
  },
  detailsRow: {
    marginTop: 20,
  },
  detailsLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#486581",
  },
  detailsValue: {
    marginTop: 6,
    fontSize: 16,
    color: "#102A43",
  },
  statusPill: {
    alignSelf: "flex-start",
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#E8F5E9",
    color: "#2E7D32",
    fontSize: 14,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  button: {
    marginTop: 28,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: "#D32F2F",
    alignItems: "center",
  },
  buttonPressed: {
    opacity: 0.9,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});