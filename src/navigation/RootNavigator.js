import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuth } from "../context/AuthContext";
import SplashScreen from "../screens/SplashScreen";
import AuthNavigator from "./AuthNavigator";
import OrganizerNavigator from "./OrganizerNavigator";
import ParticipantNavigator from "./ParticipantNavigator";
import AdminNavigator from "./AdminNavigator";

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { user, loading } = useAuth();
  if (loading) return <SplashScreen />;
  if (!user) return <AuthNavigator />;
  if (user.role === "admin") return <AdminNavigator />;
  return user.role === "organizer" ? <OrganizerNavigator /> : <ParticipantNavigator />;
}
