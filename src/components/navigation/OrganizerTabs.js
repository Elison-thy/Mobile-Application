import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import MyEventsScreen from "../../screens/organizer/MyEventsScreen";
import OrganizerDashboard from "../../screens/organizer/OrganizerDashboard";
import OrganizerProfileScreen from "../../screens/organizer/OrganizerProfileScreen";
import PaymentsScreen from "../../screens/organizer/PaymentsScreen";
import AppIcon from "../common/AppIcon";

const Tab = createBottomTabNavigator();

const icon =
  (name) =>
  ({ color }) => <AppIcon name={name} size={22} color={color} />;

export default function OrganizerTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#6366f1",
        tabBarInactiveTintColor: "#94a3b8",
        tabBarStyle: { paddingBottom: 6, paddingTop: 6, height: 62 },
      }}
    >
      <Tab.Screen
        name="Home"
        component={OrganizerDashboard}
        options={{ tabBarIcon: icon("home") }}
      />
      <Tab.Screen
        name="Events"
        component={MyEventsScreen}
        options={{ tabBarIcon: icon("calendar") }}
      />
      <Tab.Screen
        name="Payments"
        component={PaymentsScreen}
        options={{ tabBarIcon: icon("creditCard") }}
      />
      <Tab.Screen
        name="Profile"
        component={OrganizerProfileScreen}
        options={{ tabBarIcon: icon("profile") }}
      />
    </Tab.Navigator>
  );
}
