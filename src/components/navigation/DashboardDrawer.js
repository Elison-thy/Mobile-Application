import {
  createDrawerNavigator,
  DrawerToggleButton,
} from "@react-navigation/drawer";
import { Platform, useWindowDimensions } from "react-native";
import DashboardDrawerContent from "./DashboardDrawerContent";

const Drawer = createDrawerNavigator();

const roleTitles = {
  participant: "Participant Dashboard",
  organizer: "Organizer Dashboard",
  admin: "Super Admin Dashboard",
};

const roleAccents = {
  participant: "#ec4899",
  organizer: "#6366f1",
  admin: "#0f766e",
};

export default function DashboardDrawer({ role, workspace }) {
  const { width } = useWindowDimensions();
  const isPermanent = Platform.OS === "web" && width >= 900;

  return (
    <Drawer.Navigator
      drawerContent={(props) => (
        <DashboardDrawerContent {...props} role={role} />
      )}
      screenOptions={{
        drawerType: isPermanent ? "permanent" : "front",
        drawerStyle: { width: 280 },
        headerShown: true,
        headerLeft: isPermanent
          ? () => null
          : (props) => (
              <DrawerToggleButton
                {...props}
                tintColor={roleAccents[role]}
              />
            ),
        headerTitle: roleTitles[role],
        headerTitleStyle: { color: "#0f172a", fontSize: 16, fontWeight: "700" },
        headerStyle: { backgroundColor: "#fff" },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: "#f8fafc" },
      }}
    >
      <Drawer.Screen
        name="Workspace"
        component={workspace}
        options={{ title: roleTitles[role] }}
      />
    </Drawer.Navigator>
  );
}
