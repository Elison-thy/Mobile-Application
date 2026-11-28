import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import BrowseEventsScreen from "../../screens/participant/BrowseEventsScreen";
import MyTicketsScreen from "../../screens/participant/MyTicketsScreen";
import ParticipantDashboard from "../../screens/participant/ParticipantDashboard";
import ParticipantProfileScreen from "../../screens/participant/ParticipantProfileScreen";
import WishlistScreen from "../../screens/participant/WishlistScreen";
import AppIcon from "../common/AppIcon";

const Tab = createBottomTabNavigator();

const icon =
  (name) =>
  ({ color }) => <AppIcon name={name} size={22} color={color} />;

export default function ParticipantTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#ec4899",
        tabBarInactiveTintColor: "#94a3b8",
        tabBarStyle: { paddingBottom: 6, paddingTop: 6, height: 62 },
      }}
    >
      <Tab.Screen
        name="Home"
        component={ParticipantDashboard}
        options={{ tabBarIcon: icon("home") }}
      />
      <Tab.Screen
        name="Browse"
        component={BrowseEventsScreen}
        options={{ tabBarIcon: icon("search") }}
      />
      <Tab.Screen
        name="Tickets"
        component={MyTicketsScreen}
        options={{ tabBarIcon: icon("ticket") }}
      />
      <Tab.Screen
        name="Wishlist"
        component={WishlistScreen}
        options={{ tabBarIcon: icon("heart") }}
      />
      <Tab.Screen
        name="Profile"
        component={ParticipantProfileScreen}
        options={{ tabBarIcon: icon("profile") }}
      />
    </Tab.Navigator>
  );
}
