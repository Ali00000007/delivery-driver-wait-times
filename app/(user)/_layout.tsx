import { supabase } from "@/lib/supabase";
import {
    DrawerContentComponentProps,
    DrawerContentScrollView,
    DrawerItem,
    DrawerItemList,
} from "@react-navigation/drawer";
import { useRouter } from "expo-router";
import { Drawer } from "expo-router/drawer";
import { View } from "react-native";

function CustomDrawerContent(props: DrawerContentComponentProps) {
  const router = useRouter();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace("/(auth)/sign-in");
  };

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={{ flex: 1, justifyContent: "space-between" }}>
      <View>
        <DrawerItemList {...props} />
      </View>

      <View>
        <DrawerItem label="Sign Out" onPress={handleSignOut} />
      </View>
    </DrawerContentScrollView>
  );
}

export default function DrawerLayout() {
  return (
    <Drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{ headerShown: true }}
    >
      <Drawer.Screen name="dashboard" options={{ title: "Dashboard" }} />
      <Drawer.Screen name="restaurants" options={{ title: "Restaurants" }} />
      <Drawer.Screen name="current-restaurant" options={{ title: "Current Restaurant" }} />
      <Drawer.Screen
        name="restaurant/[id]"
        options={{
          title: "Restaurant Details",
          drawerItemStyle: { display: "none" },
        }}
      />
    </Drawer>
  );
}