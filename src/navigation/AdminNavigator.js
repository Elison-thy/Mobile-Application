import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DashboardDrawer from "../components/navigation/DashboardDrawer";
import AdminDashboardScreen from "../screens/admin/AdminDashboardScreen";
import AdminToolsScreen from "../screens/admin/AdminToolsScreen";
import AuditLogsScreen from "../screens/admin/AuditLogsScreen";

const Stack = createNativeStackNavigator();

function AdminStack() {
  return (
    <Stack.Navigator
      initialRouteName="AdminDashboard"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
      <Stack.Screen name="AuditLogs" component={AuditLogsScreen} />
      <Stack.Screen name="AdminTools" component={AdminToolsScreen} />
    </Stack.Navigator>
  );
}

export default function AdminNavigator() {
  return <DashboardDrawer role="admin" workspace={AdminStack} />;
}
