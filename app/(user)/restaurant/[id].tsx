import { HourlyWaitChart } from "@/components/restaurant/HourlyWaitChart";
import { useCheckInUpdates } from "@/hooks/useCheckInUpdates";
import {
    fetchRestaurantDetailAnalytics,
    fetchRestaurantStats,
    type RestaurantDetailAnalytics,
} from "@/lib/services/restaurantService";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

const emptyAnalytics: RestaurantDetailAnalytics = {
  waitingCount: 0,
  avgWaitMinutes: 0,
  hourlyWaitByHour: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    avgWaitMinutes: 0,
    sampleSize: 0,
  })),
  currentHourHistoricalAverage: 0,
  currentHourSampleSize: 0,
  currentHourHistoricalBasis: "none",
};

export default function RestaurantDetailsScreen() {
  const params = useLocalSearchParams<{ id?: string; name?: string }>();
  const restaurantId = useMemo(() => Number(params.id), [params.id]);
  const restaurantName = params.name || "Restaurant";

  const [analytics, setAnalytics] = useState<RestaurantDetailAnalytics>(emptyAnalytics);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    if (!Number.isFinite(restaurantId)) {
      setError("Invalid restaurant id");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await fetchRestaurantDetailAnalytics(restaurantId);
      setAnalytics(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load restaurant details";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const refreshLiveStats = useCallback(async () => {
    const stats = (await fetchRestaurantStats([restaurantId]))[restaurantId];

    if (stats) {
      setAnalytics((prev) => ({ ...prev, ...stats }));
    }
  }, [restaurantId]);

  useCheckInUpdates(refreshLiveStats, !loading && !error);

  const currentHour = new Date().getHours();
  const historicalBasisLabel =
    analytics.currentHourHistoricalBasis === "sameWeekday"
      ? `Based on this weekday at ${currentHour}:00 from previous days`
      : analytics.currentHourHistoricalBasis === "sameHourAnyDay"
        ? `Based on previous days at ${currentHour}:00 across all weekdays`
        : analytics.currentHourHistoricalBasis === "overallRestaurant"
          ? "Based on overall historical average for this restaurant"
          : `No prior data at ${currentHour}:00 yet`;

  if (loading) {
    return (
      <View style={styles.centeredState}>
        <ActivityIndicator size="large" color="#0D47A1" />
        <Text style={styles.stateText}>Loading restaurant insights...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centeredState}>
        <Text style={styles.errorTitle}>Could not load details</Text>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable onPress={loadAnalytics} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Text style={styles.name}>{restaurantName}</Text>

      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Current Drivers Waiting</Text>
          <Text style={styles.metricValue}>{analytics.waitingCount}</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Current Average Wait</Text>
          <Text style={styles.metricValue}>{Math.round(analytics.avgWaitMinutes)} min</Text>
        </View>
      </View>

      <View style={styles.currentHourCard}>
        <Text style={styles.currentHourTitle}>Current Hour Historical Average</Text>
        <Text style={styles.currentHourValue}>
          {Math.round(analytics.currentHourHistoricalAverage)} min
        </Text>
        <Text style={styles.currentHourCaption}>
          {historicalBasisLabel}
          {analytics.currentHourSampleSize > 0
            ? ` (${analytics.currentHourSampleSize} samples)`
            : " (no prior samples yet)"}
        </Text>
      </View>

      <HourlyWaitChart data={analytics.hourlyWaitByHour} highlightedHour={currentHour} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#F4F7FB",
  },
  container: {
    padding: 16,
  },
  centeredState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#F4F7FB",
  },
  stateText: {
    marginTop: 14,
    fontSize: 15,
    color: "#486581",
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#A61B1B",
  },
  errorText: {
    marginTop: 10,
    color: "#486581",
    textAlign: "center",
  },
  retryButton: {
    marginTop: 18,
    backgroundColor: "#0D47A1",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  name: {
    fontSize: 28,
    fontWeight: "800",
    color: "#102A43",
    marginBottom: 14,
  },
  metricsRow: {
    flexDirection: "row",
    gap: 12,
  },
  metricCard: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderWidth: 1,
    borderColor: "#E8EEF5",
  },
  metricLabel: {
    color: "#627D98",
    fontSize: 12,
    fontWeight: "600",
  },
  metricValue: {
    marginTop: 10,
    color: "#102A43",
    fontSize: 24,
    fontWeight: "800",
  },
  currentHourCard: {
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: "#E3F2FD",
    padding: 16,
  },
  currentHourTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0D47A1",
  },
  currentHourValue: {
    marginTop: 8,
    fontSize: 30,
    fontWeight: "800",
    color: "#0B3D91",
  },
  currentHourCaption: {
    marginTop: 8,
    color: "#334E68",
    fontSize: 13,
    lineHeight: 18,
  },
});
