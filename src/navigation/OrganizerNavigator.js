import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DashboardDrawer from "../components/navigation/DashboardDrawer";
import OrganizerTabs from "../components/navigation/OrganizerTabs";
import CreateEventScreen from "../screens/organizer/CreateEventScreen";
import EarningsScreen from "../screens/organizer/EarningsScreen";
import EditEventScreen from "../screens/organizer/EditEventScreen";
import FeedbackScreen from "../screens/organizer/FeedbackScreen";
import ManageTicketsScreen from "../screens/organizer/ManageTicketsScreen";
import NotifyScreen from "../screens/organizer/NotifyScreen";
import OrganizerNotificationsScreen from "../screens/organizer/OrganizerNotificationsScreen";
import ParticipantsScreen from "../screens/organizer/ParticipantsScreen";
import PaymentsScreen from "../screens/organizer/PaymentsScreen";
import ResourcesScreen from "../screens/organizer/ResourcesScreen";
import StickersScreen from "../screens/organizer/StickersScreen";
import WeeklyScreen from "../screens/organizer/WeeklyScreen";

const Stack = createNativeStackNavigator();

function OrganizerStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={OrganizerTabs} />
      <Stack.Screen name="CreateEvent" component={CreateEventScreen} />
      <Stack.Screen name="EditEvent" component={EditEventScreen} />
      <Stack.Screen name="ManageTickets" component={ManageTicketsScreen} />
      <Stack.Screen name="Stickers" component={StickersScreen} />
      <Stack.Screen name="Participants" component={ParticipantsScreen} />
      <Stack.Screen name="Feedback" component={FeedbackScreen} />
      <Stack.Screen name="Notify" component={NotifyScreen} />
      <Stack.Screen name="Weekly" component={WeeklyScreen} />
      <Stack.Screen name="Earnings" component={EarningsScreen} />
      <Stack.Screen name="Payments" component={PaymentsScreen} />
      <Stack.Screen name="Resources" component={ResourcesScreen} />
      <Stack.Screen
        name="OrganizerNotifications"
        component={OrganizerNotificationsScreen}
      />
    </Stack.Navigator>
  );
}

export default function OrganizerNavigator() {
  return <DashboardDrawer role="organizer" workspace={OrganizerStack} />;
}
