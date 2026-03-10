import React from "react";
import { Button, StyleSheet, Text, View } from "react-native";

interface StateComponentProps {
  onRetry?: () => void;
}

export const LoadingState: React.FC = () => (
  <View style={styles.center}>
    <Text>Loading restaurants...</Text>
  </View>
);

export const LocationLoadingState: React.FC = () => (
  <View style={styles.center}>
    <Text>Loading location...</Text>
  </View>
);

export const ErrorState: React.FC<StateComponentProps & { error: string }> = ({
  error,
  onRetry,
}) => (
  <View style={styles.center}>
    <Text style={styles.errorText}>Error: {error}</Text>
    {onRetry && <Button title="Retry" onPress={onRetry} />}
  </View>
);

export const EmptyState: React.FC = () => (
  <View style={styles.center}>
    <Text>No restaurants found nearby.</Text>
  </View>
);

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    color: "red",
    marginBottom: 16,
    textAlign: "center",
  },
});
