import { supabase } from "@/lib/supabase";
import { useRouter } from "expo-router";
import {
    Drawer,
    DrawerContentScrollView,
    DrawerItem,
    DrawerItemList,
    type DrawerContentComponentProps,
} from "expo-router/drawer";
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

      {/* Sign Out at bottom */}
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
    </Drawer>
  );
}