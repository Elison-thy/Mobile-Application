import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import WelcomeScreen from "../screens/auth/WelcomeScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterAdminScreen from "../screens/auth/RegisterAdminScreen";
import RegisterOrganizerScreen from "../screens/auth/RegisterOrganizerScreen";
import RegisterParticipantScreen from "../screens/auth/RegisterParticipantScreen";

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="RegisterAdmin" component={RegisterAdminScreen} />
      <Stack.Screen name="RegisterOrganizer" component={RegisterOrganizerScreen} />
      <Stack.Screen name="RegisterParticipant" component={RegisterParticipantScreen} />
    </Stack.Navigator>
  );
}
