import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

type Restaurant = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  estimated_wait?: number;
};

export default function Restaurants() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRestaurants = async () => {
      const { data, error } = await supabase
        .from("restaurants")
        .select("*")
        .order("name");

      if (error) {
      } else {
        setRestaurants(data ?? []);
      }
      setLoading(false);
    };

    fetchRestaurants();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading restaurants...</Text>
      </View>
    );
  }

  if (!loading && restaurants.length === 0) {
    return (
      <View style={styles.center}>
        <Text>No restaurants found. Check your Supabase table!</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Restaurants</Text>
      <FlatList
        data={restaurants}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.address}>{item.address}</Text>
            {item.estimated_wait !== undefined && (
              <Text style={styles.wait}>Wait: {item.estimated_wait} min</Text>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 10 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 18, marginBottom: 10 },
  card: {
    padding: 15,
    marginVertical: 8,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
  },
  name: { fontSize: 16, fontWeight: "bold" },
  address: { fontSize: 14, color: "#555" },
  wait: { fontSize: 14, color: "#333", marginTop: 4 },
});