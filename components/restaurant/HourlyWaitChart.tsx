import { type HourlyWaitStat } from "@/lib/services/restaurantService";
import { ScrollView, StyleSheet, Text, View } from "react-native";

interface HourlyWaitChartProps {
  data: HourlyWaitStat[];
  highlightedHour: number;
}

const formatHourLabel = (hour: number) => {
  if (hour === 0) return "12a";
  if (hour < 12) return `${hour}a`;
  if (hour === 12) return "12p";
  return `${hour - 12}p`;
};

export const HourlyWaitChart = ({ data, highlightedHour }: HourlyWaitChartProps) => {
  const maxAvg = Math.max(...data.map((item) => item.avgWaitMinutes), 1);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.title}>Wait Time Across The Day</Text>
      <Text style={styles.subtitle}>Average minutes by check-in hour</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chartRow}>
        {data.map((point) => {
          const barHeight = Math.max(8, (point.avgWaitMinutes / maxAvg) * 120);
          const isHighlighted = point.hour === highlightedHour;

          return (
            <View key={point.hour} style={styles.column}>
              <Text style={[styles.valueLabel, isHighlighted && styles.highlightedValueLabel]}>
                {point.sampleSize > 0 ? Math.round(point.avgWaitMinutes) : 0}
              </Text>

              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    { height: barHeight },
                    isHighlighted && styles.highlightedBar,
                  ]}
                />
              </View>

              <Text style={[styles.hourLabel, isHighlighted && styles.highlightedHourLabel]}>
                {formatHourLabel(point.hour)}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 18,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8EEF5",
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: "#102A43",
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: "#627D98",
  },
  chartRow: {
    paddingTop: 18,
    paddingBottom: 8,
    gap: 8,
  },
  column: {
    width: 26,
    alignItems: "center",
  },
  valueLabel: {
    marginBottom: 8,
    fontSize: 11,
    fontWeight: "600",
    color: "#627D98",
  },
  highlightedValueLabel: {
    color: "#0D47A1",
  },
  barContainer: {
    height: 130,
    justifyContent: "flex-end",
  },
  bar: {
    width: 16,
    borderRadius: 999,
    backgroundColor: "#8CC6FF",
  },
  highlightedBar: {
    backgroundColor: "#0D47A1",
  },
  hourLabel: {
    marginTop: 8,
    fontSize: 10,
    color: "#627D98",
  },
  highlightedHourLabel: {
    color: "#0D47A1",
    fontWeight: "700",
  },
});
