import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DashboardDrawer from "../components/navigation/DashboardDrawer";
import ParticipantTabs from "../components/navigation/ParticipantTabs";
import EventDetailsScreen from "../screens/participant/EventDetailsScreen";
import BuyTicketScreen from "../screens/participant/BuyTicketScreen";
import TicketDetailsScreen from "../screens/participant/TicketDetailsScreen";
import PrintTicketScreen from "../screens/participant/PrintTicketScreen";
import SubmitFeedbackScreen from "../screens/participant/SubmitFeedbackScreen";
import NotificationsScreen from "../screens/participant/NotificationsScreen";

const Stack = createNativeStackNavigator();

function ParticipantStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={ParticipantTabs} />
      <Stack.Screen name="EventDetails" component={EventDetailsScreen} />
      <Stack.Screen name="BuyTicket" component={BuyTicketScreen} />
      <Stack.Screen name="TicketDetails" component={TicketDetailsScreen} />
      <Stack.Screen name="PrintTicket" component={PrintTicketScreen} />
      <Stack.Screen name="SubmitFeedback" component={SubmitFeedbackScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
    </Stack.Navigator>
  );
}

export default function ParticipantNavigator() {
  return <DashboardDrawer role="participant" workspace={ParticipantStack} />;
}
