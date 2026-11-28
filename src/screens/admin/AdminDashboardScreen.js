import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { adminDashboard } from "../../api/admin";
import AppIcon from "../../components/common/AppIcon";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";
import adminColors from "../../theme/adminColors";
import { formatCurrency } from "../../utils/format";

const emptyDashboard = {
  stats: {
    total_events: 0,
    total_organizers: 0,
    total_participants: 0,
    tickets_sold: 0,
    total_revenue: 0,
    total_notifications: 0,
    total_activity: 0,
    upcoming_events: 0,
  },
  compactButton: { marginBottom: 0 },
  topEvents: [],
  recentActivity: [],
};

export default function AdminDashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { width: windowWidth } = useWindowDimensions();
  const viewportWidth =
    Platform.OS === "web" && windowWidth >= 900
      ? windowWidth - 280
      : windowWidth;
  const compactLayout = viewportWidth < 620;
  const statCardWidth =
    viewportWidth >= 1250
      ? "15.8%"
      : viewportWidth >= 900
        ? "31.8%"
        : "48%";
  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    try {
      const result = await adminDashboard();
      if (!result.ok)
        throw new Error(result.error || "Could not load admin dashboard");
      setDashboard(result.data);
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Could not load admin dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => loadDashboard());
    loadDashboard();
    return unsubscribe;
  }, [loadDashboard, navigation]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={adminColors.primary} />
        <Text style={styles.loadingText}>Loading system overview...</Text>
      </SafeAreaView>
    );
  }

  const stats = dashboard.stats || emptyDashboard.stats;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            maxWidth: viewportWidth >= 700 ? 1400 : undefined,
            paddingHorizontal: viewportWidth < 380 ? 14 : viewportWidth >= 900 ? 28 : 20,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadDashboard(true)}
            tintColor={adminColors.primary}
          />
        }
      >
        <View style={[styles.header, compactLayout && styles.headerCompact]}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>EVENTHUB CONTROL</Text>
            <Text style={styles.title}>System overview</Text>
            <Text style={styles.subtitle}>
              Welcome back, {user?.name || "Super Admin"}
            </Text>
          </View>
          <View style={[styles.actionsRow, compactLayout && styles.actionsRowCompact]}>
            <Pressable
              onPress={() => navigation.navigate("AdminTools")}
              style={[styles.primaryButton, compactLayout && styles.compactButton]}
            >
              <Text style={styles.primaryButtonText}>Admin tools</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate("AuditLogs")}
              style={[styles.primaryButton, compactLayout && styles.compactButton]}
            >
              <Text style={styles.primaryButtonText}>View activity</Text>
            </Pressable>
            <Pressable
              onPress={logout}
              style={[styles.secondaryButton, compactLayout && styles.compactButton]}
            >
              <Text style={styles.secondaryButtonText}>Sign out</Text>
            </Pressable>
          </View>
        </View>

        {error ? (
          <Pressable onPress={() => loadDashboard()} style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.errorHint}>Tap to retry</Text>
          </Pressable>
        ) : null}

        <LinearGradient colors={adminColors.hero} style={styles.hero}>
          <Text style={styles.heroLabel}>TOTAL PLATFORM REVENUE</Text>
          <Text style={styles.heroValue}>
            {formatCurrency(stats.total_revenue)}
          </Text>
          <Text style={styles.heroHint}>
            {stats.upcoming_events} upcoming events monitored
          </Text>
        </LinearGradient>

        <View style={styles.grid}>
          <Stat width={statCardWidth} icon="ticket" label="Events" value={stats.total_events} />
          <Stat
            width={statCardWidth}
            icon="people"
            label="Organizers"
            value={stats.total_organizers}
          />
          <Stat
            width={statCardWidth}
            icon="handshake"
            label="Participants"
            value={stats.total_participants}
          />
          <Stat
            width={statCardWidth}
            icon="creditCard"
            label="Tickets sold"
            value={stats.tickets_sold}
          />
          <Stat
            width={statCardWidth}
            icon="megaphone"
            label="Notifications"
            value={stats.total_notifications}
          />
          <Stat
            width={statCardWidth}
            icon="audit"
            label="Audit entries"
            value={stats.total_activity}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Revenue by month</Text>
          <RevenueChart data={dashboard.revenueByMonth || []} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top events by revenue</Text>
          {dashboard.topEvents?.length ? (
            dashboard.topEvents.map((event) => (
              <View key={event.id} style={styles.listRow}>
                <View style={styles.listTextBox}>
                  <Text style={styles.listTitle}>{event.title}</Text>
                  <Text style={styles.listMeta}>
                    {event.location || "Location unavailable"}
                  </Text>
                </View>
                <View style={styles.listValueBox}>
                  <Text style={styles.listValue}>
                    {formatCurrency(event.revenue)}
                  </Text>
                  <Text style={styles.listSubValue}>
                    {event.tickets_sold} tickets
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No event revenue data yet.</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent activity</Text>
          {dashboard.recentActivity?.length ? (
            dashboard.recentActivity.map((entry) => (
              <View key={entry.id} style={styles.activityRow}>
                <View style={styles.activityMeta}>
                  <Text style={styles.activityActor}>
                    {entry.actor_name || entry.actor_email || "System"}
                  </Text>
                  <Text style={styles.activityRoute}>{entry.action}</Text>
                </View>
                <Text style={styles.activityStatus}>{entry.status_code}</Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No recent activity yet.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ icon, label, value, width }) {
  return (
    <View style={[styles.statCard, { width }]}>
      <AppIcon
        name={icon}
        size={20}
        color={adminColors.primary}
        style={styles.statIcon}
      />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function RevenueChart({ data }) {
  const max = Math.max(1, ...data.map((item) => Number(item.revenue) || 0));
  if (!data.length) {
    return (
      <View style={styles.chartEmpty}>
        <Text style={styles.emptyText}>No monthly revenue recorded yet.</Text>
      </View>
    );
  }
  return (
    <View accessibilityLabel="Monthly revenue bar chart" style={styles.chart}>
      {data.map((item) => {
        const revenue = Number(item.revenue) || 0;
        const barHeight = Math.max(3, Math.round((revenue / max) * 116));
        return (
          <View key={item.month_key} style={styles.chartColumn}>
            <Text numberOfLines={1} style={styles.chartValue}>
              {formatCurrency(revenue)}
            </Text>
            <View style={styles.chartTrack}>
              <View style={[styles.chartBar, { height: barHeight }]} />
            </View>
            <Text style={styles.chartLabel}>{item.month_label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: adminColors.background, flex: 1 },
  centered: {
    alignItems: "center",
    backgroundColor: adminColors.background,
    flex: 1,
    justifyContent: "center",
  },
  loadingText: { color: colors.textMuted, fontSize: 13, marginTop: 12 },
  content: { alignSelf: "center", paddingVertical: 20, paddingBottom: 32, width: "100%" },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
    marginBottom: 18,
  },
  headerCompact: { flexDirection: "column" },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: {
    color: adminColors.accent,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.1,
    marginBottom: 5,
  },
  title: { color: colors.text, flexShrink: 1, fontSize: 26, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 5 },
  actionsRow: { alignItems: "flex-end", marginLeft: 10 },
  actionsRowCompact: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginLeft: 0,
  },
  primaryButton: {
    backgroundColor: adminColors.primary,
    borderRadius: 10,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  primaryButtonText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  secondaryButton: {
    borderColor: adminColors.border,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  secondaryButtonText: { color: colors.text, fontSize: 11, fontWeight: "700" },
  hero: { borderRadius: 18, marginBottom: 18, padding: 18 },
  heroLabel: {
    color: "rgba(255,255,255,0.86)",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  heroValue: { color: "#fff", fontSize: 30, fontWeight: "900", marginTop: 8 },
  heroHint: { color: "rgba(255,255,255,0.86)", fontSize: 12, marginTop: 5 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  statCard: {
    backgroundColor: adminColors.surface,
    borderColor: adminColors.border,
    borderRadius: 14,
    borderTopWidth: 4,
    borderWidth: 1,
    marginBottom: 8,
    padding: 14,
  },
  statIcon: { fontSize: 20, marginBottom: 8 },
  statLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  statValue: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 6,
  },
  section: {
    backgroundColor: adminColors.surface,
    borderColor: adminColors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    padding: 16,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 12,
  },
  chart: {
    alignItems: "flex-end",
    flexDirection: "row",
    height: 168,
    justifyContent: "space-around",
    paddingTop: 8,
  },
  chartColumn: {
    alignItems: "center",
    flex: 1,
    height: "100%",
    justifyContent: "flex-end",
    minWidth: 0,
  },
  chartValue: {
    color: colors.textMuted,
    fontSize: 8,
    height: 16,
    maxWidth: "100%",
  },
  chartTrack: {
    alignItems: "center",
    backgroundColor: adminColors.surfaceMuted,
    borderRadius: 5,
    height: 120,
    justifyContent: "flex-end",
    overflow: "hidden",
    width: "58%",
  },
  chartBar: {
    backgroundColor: adminColors.primary,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    minHeight: 3,
    width: "100%",
  },
  chartLabel: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: "800",
    height: 16,
    marginTop: 6,
  },
  chartEmpty: {
    alignItems: "center",
    backgroundColor: adminColors.background,
    borderRadius: 10,
    minHeight: 110,
    justifyContent: "center",
    padding: 16,
  },
  listRow: {
    alignItems: "center",
    backgroundColor: adminColors.background,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
    padding: 12,
  },
  listTextBox: { flex: 1, marginRight: 8 },
  listTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
  listMeta: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  listValueBox: { alignItems: "flex-end" },
  listValue: {
    color: adminColors.primaryDeep,
    fontSize: 15,
    fontWeight: "900",
  },
  listSubValue: { color: colors.textMuted, fontSize: 10, marginTop: 2 },
  activityRow: {
    alignItems: "center",
    borderBottomColor: adminColors.surfaceMuted,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 10,
    paddingTop: 10,
  },
  activityMeta: { flex: 1, paddingRight: 10 },
  activityActor: { color: colors.text, fontSize: 12, fontWeight: "800" },
  activityRoute: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  activityStatus: {
    backgroundColor: adminColors.successSoft,
    borderRadius: 6,
    color: adminColors.success,
    fontSize: 10,
    fontWeight: "800",
    overflow: "hidden",
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  emptyBox: {
    alignItems: "center",
    backgroundColor: adminColors.background,
    borderRadius: 10,
    padding: 16,
  },
  emptyText: { color: colors.textMuted, fontSize: 12 },
  errorBox: {
    backgroundColor: adminColors.dangerSoft,
    borderColor: "#E9C6C0",
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
    padding: 12,
  },
  errorText: { color: colors.danger },
  errorHint: { color: colors.danger, fontSize: 10, marginTop: 5 },
});
