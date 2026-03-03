import { View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { useLocation } from "../../provider/locationProvider";

export default function Dashboard() {
  const { location } = useLocation();

  if (!location) return <View style={{ flex: 1 }} />;

  return (
    <MapView
      style={{ flex: 1 }}
      region={{
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }}
    >
      <Marker
        coordinate={{
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        }}
        title="You"
      />
    </MapView>
  );
}