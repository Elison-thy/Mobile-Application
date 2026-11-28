import { DrawerContentScrollView } from "@react-navigation/drawer";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import AppIcon from "../common/AppIcon";

const menuItems = {
  participant: [
    { label: "Dashboard", icon: "home", screen: "Tabs", params: { screen: "Home" } },
    { label: "Browse Events", icon: "search", screen: "Tabs", params: { screen: "Browse" } },
    { label: "My Tickets", icon: "ticket", screen: "Tabs", params: { screen: "Tickets" } },
    { label: "Wishlist", icon: "heart", screen: "Tabs", params: { screen: "Wishlist" } },
    { label: "Notifications", icon: "bell", screen: "Notifications" },
    { label: "My Profile", icon: "profile", screen: "Tabs", params: { screen: "Profile" } },
  ],
  organizer: [
    { label: "Dashboard", icon: "home", screen: "Tabs", params: { screen: "Home" } },
    { label: "My Events", icon: "calendar", screen: "Tabs", params: { screen: "Events" } },
    { label: "Create Event", icon: "sparkles", screen: "CreateEvent" },
    { label: "Manage Tickets", icon: "ticket", screen: "ManageTickets" },
    { label: "Participants", icon: "people", screen: "Participants" },
    { label: "Payments", icon: "creditCard", screen: "Tabs", params: { screen: "Payments" } },
    { label: "Earnings", icon: "money", screen: "Earnings" },
    { label: "Feedback", icon: "star", screen: "Feedback" },
    { label: "Announcements", icon: "megaphone", screen: "Notify" },
    { label: "Notifications", icon: "bell", screen: "OrganizerNotifications" },
    { label: "Resources", icon: "info", screen: "Resources" },
    { label: "My Profile", icon: "profile", screen: "Tabs", params: { screen: "Profile" } },
  ],
  admin: [
    { label: "Overview", icon: "home", screen: "AdminDashboard" },
    { label: "Manage Events", icon: "calendar", screen: "AdminTools", params: { section: "events" } },
    { label: "Manage Users", icon: "people", screen: "AdminTools", params: { section: "accounts" } },
    { label: "Registration Keys", icon: "key", screen: "AdminTools", params: { section: "keys" } },
    { label: "Announcements", icon: "megaphone", screen: "AdminTools", params: { section: "notifications" } },
    { label: "Audit Logs", icon: "audit", screen: "AuditLogs" },
  ],
};

const roleLabels = {
  participant: "Participant",
  organizer: "Organizer",
  admin: "Super Admin",
};

const roleAccents = {
  participant: "#ec4899",
  organizer: "#6366f1",
  admin: "#0f766e",
};

export default function DashboardDrawerContent({ navigation, role, ...props }) {
  const { user, logout } = useAuth();
  const accent = roleAccents[role];
  const displayName =
    user?.name ||
    user?.fullName ||
    user?.adminName ||
    user?.organizerName ||
    user?.email ||
    "Account";

  const openScreen = (item) => {
    navigation.navigate("Workspace", {
      screen: item.screen,
      ...(item.params ? { params: item.params } : {}),
    });
    navigation.closeDrawer();
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.content}
    >
      <View style={[styles.brandBlock, { borderBottomColor: `${accent}30` }]}>
        <View style={[styles.brandIcon, { backgroundColor: `${accent}16` }]}>
          <AppIcon name="sparkles" size={22} color={accent} />
        </View>
        <Text style={styles.brand}>EventHub</Text>
        <Text style={styles.role}>{roleLabels[role]} workspace</Text>
      </View>

      <View style={styles.account}>
        <View style={[styles.avatar, { backgroundColor: accent }]}>
          <Text style={styles.avatarText}>
            {String(displayName).charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.accountCopy}>
          <Text numberOfLines={1} style={styles.accountName}>
            {displayName}
          </Text>
          <Text style={styles.accountRole}>{roleLabels[role]}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>MENU</Text>
      <View style={styles.menu}>
        {menuItems[role].map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            onPress={() => openScreen(item)}
            style={({ pressed }) => [
              styles.menuItem,
              pressed && { backgroundColor: `${accent}12` },
            ]}
          >
            <AppIcon name={item.icon} size={19} color={accent} />
            <Text style={styles.menuLabel}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={logout}
          style={({ pressed }) => [
            styles.menuItem,
            pressed && styles.logoutPressed,
          ]}
        >
          <AppIcon name="lock" size={19} color="#dc2626" />
          <Text style={styles.logoutLabel}>Sign out</Text>
        </Pressable>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingBottom: 12 },
  brandBlock: {
    alignItems: "flex-start",
    borderBottomWidth: 1,
    marginBottom: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  brandIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 40,
    justifyContent: "center",
    marginBottom: 10,
    width: 40,
  },
  brand: { color: "#0f172a", fontSize: 21, fontWeight: "900" },
  role: { color: "#64748b", fontSize: 12, marginTop: 3 },
  account: {
    alignItems: "center",
    flexDirection: "row",
    marginBottom: 20,
    paddingHorizontal: 18,
  },
  avatar: {
    alignItems: "center",
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  avatarText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  accountCopy: { flex: 1, marginLeft: 10 },
  accountName: { color: "#0f172a", fontSize: 13, fontWeight: "700" },
  accountRole: { color: "#64748b", fontSize: 11, marginTop: 3 },
  sectionTitle: {
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 8,
    paddingHorizontal: 20,
  },
  menu: { gap: 3, paddingHorizontal: 10 },
  menuItem: {
    alignItems: "center",
    borderRadius: 10,
    flexDirection: "row",
    minHeight: 44,
    paddingHorizontal: 11,
  },
  menuLabel: {
    color: "#334155",
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 12,
  },
  footer: {
    borderTopColor: "#e2e8f0",
    borderTopWidth: 1,
    marginTop: "auto",
    paddingHorizontal: 10,
    paddingTop: 12,
  },
  logoutPressed: { backgroundColor: "#fef2f2" },
  logoutLabel: {
    color: "#dc2626",
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    marginLeft: 12,
  },
});
