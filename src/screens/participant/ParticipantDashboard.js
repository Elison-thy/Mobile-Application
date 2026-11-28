import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "../../context/AuthContext";
import { participantDashboard } from "../../api/dashboard";
import CountdownTimer from "../../components/events/CountdownTimer";
import { colors } from "../../theme";
import { formatCurrency } from "../../utils/format";

const emptyDashboard = {
  stats: { tickets: 0, upcoming: 0, avg_rating: 0, unread: 0 },
  nextEvent: null,
  featured: [],
  weekEvents: [],
  notifications: [],
};

export default function ParticipantDashboard({ navigation }) {
  const { user } = useAuth();
  const { width: windowWidth } = useWindowDimensions();
  const viewportWidth =
    Platform.OS === "web" && windowWidth >= 900
      ? windowWidth - 280
      : windowWidth;
  const contentPadding = viewportWidth < 380 ? 14 : viewportWidth >= 700 ? 24 : 18;
  const statCardWidth =
    viewportWidth >= 980 ? "23.5%" : viewportWidth >= 700 ? "31.8%" : "48%";
  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const response = await participantDashboard();
      if (!response.ok) throw new Error(response.error || "Could not load dashboard");
      setDashboard(response.data);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.message || "Could not load dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  if (loading) {
    return <SafeAreaView style={styles.loading}><ActivityIndicator size="large" color={colors.accent} /><Text style={styles.loadingText}>Loading your dashboard...</Text></SafeAreaView>;
  }

  const stats = dashboard.stats || emptyDashboard.stats;
  const displayName = user?.firstName || user?.name || "there";
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            maxWidth: viewportWidth >= 700 ? 1240 : undefined,
            paddingHorizontal: contentPadding,
          },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadDashboard(true)} tintColor={colors.accent} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>PARTICIPANT DASHBOARD</Text>
            <Text style={styles.title}>Hey, {displayName} 👋</Text>
            <Text style={styles.subtitle}>Discover what&apos;s happening around you.</Text>
          </View>
          <Pressable style={styles.bell} onPress={() => navigation.navigate("Notifications")} accessibilityLabel="Open notifications">
            <Text style={styles.bellText}>🔔</Text>
            {Number(stats.unread) > 0 ? <View style={styles.bellDot} /> : null}
          </Pressable>
        </View>

        {error ? <Pressable onPress={() => loadDashboard()} style={styles.error}><Text style={styles.errorText}>{error}</Text><Text style={styles.retry}>Tap to retry</Text></Pressable> : null}

        <View style={styles.statsGrid}>
          <StatCard width={statCardWidth} icon="🎟️" label="My tickets" value={stats.tickets} />
          <StatCard width={statCardWidth} icon="📅" label="Upcoming" value={stats.upcoming} />
          <StatCard width={statCardWidth} icon="⭐" label="Avg rating" value={Number(stats.avg_rating) ? stats.avg_rating : "—"} />
          <StatCard width={statCardWidth} icon="🔔" label="Notifications" value={stats.unread} danger={Number(stats.unread) > 0} />
        </View>

        {dashboard.nextEvent ? (
          <View style={styles.section}>
            <LinearGradient colors={[colors.accent, colors.purple]} style={styles.nextEvent}>
              <Text style={styles.nextEyebrow}>🎯 YOUR NEXT EVENT</Text>
              <Text style={styles.nextTitle}>{dashboard.nextEvent.title}</Text>
              <Text style={styles.nextMeta}>📅 {formatDate(dashboard.nextEvent.event_date)}</Text>
              <Text style={styles.nextMeta}>🕐 {formatTime(dashboard.nextEvent.start_time)}  ·  📍 {dashboard.nextEvent.location}</Text>
              <CountdownTimer eventDate={dashboard.nextEvent.event_date} startTime={dashboard.nextEvent.start_time} light />
              <Pressable style={styles.nextButton} onPress={() => navigation.navigate("EventDetails", { eventId: dashboard.nextEvent.id })}><Text style={styles.nextButtonText}>View event details  →</Text></Pressable>
            </LinearGradient>
          </View>
        ) : null}

        <SectionHeader title="🔥 Featured events" action="See all" onPress={() => navigation.navigate("Browse")} />
        {dashboard.featured.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
          {dashboard.featured.map((event) => <EventCard key={event.id} event={event} onPress={() => navigation.navigate("EventDetails", { eventId: event.id })} />)}
        </ScrollView> : <EmptyRow text="No featured events yet." />}

        <SectionHeader title="📅 This week" />
        {dashboard.weekEvents.length ? dashboard.weekEvents.map((event) => <WeekRow key={event.id} event={event} onPress={() => navigation.navigate("EventDetails", { eventId: event.id })} />) : <EmptyRow text="No events this week." />}

        <SectionHeader title="🔔 Recent alerts" action="All" onPress={() => navigation.navigate("Notifications")} />
        {dashboard.notifications.length ? dashboard.notifications.map((notification) => <NotificationRow key={notification.id} notification={notification} />) : <EmptyRow text="No notifications yet." />}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ icon, label, value, danger, width }) {
  return <View style={[styles.statCard, { width }]}><Text style={styles.statIcon}>{icon}</Text><Text style={styles.statLabel}>{label}</Text><Text style={[styles.statValue, danger && styles.danger]}>{value}</Text></View>;
}

function SectionHeader({ title, action, onPress }) {
  return <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{title}</Text>{action ? <Pressable onPress={onPress}><Text style={styles.action}>{action}  →</Text></Pressable> : null}</View>;
}

function EventCard({ event, onPress }) {
  return <Pressable style={styles.eventCard} onPress={onPress}><Text style={styles.sticker}>{event.stickers || "FEATURED"}</Text><Text style={styles.eventTitle} numberOfLines={2}>{event.title}</Text><Text style={styles.muted}>📅 {formatDate(event.event_date)}</Text><Text style={styles.muted}>📍 {event.location}</Text>{event.min_price !== null ? <Text style={styles.price}>From {formatCurrency(event.min_price)}</Text> : null}</Pressable>;
}

function WeekRow({ event, onPress }) {
  return <Pressable style={styles.weekRow} onPress={onPress}><View style={styles.dateBlock}><Text style={styles.dateDay}>{dayOfMonth(event.event_date)}</Text><Text style={styles.dateMonth}>{month(event.event_date)}</Text></View><View style={styles.rowCopy}><Text style={styles.rowTitle} numberOfLines={1}>{event.title}</Text><Text style={styles.muted}>🕐 {formatTime(event.start_time)}  ·  {event.location}</Text></View></Pressable>;
}

function NotificationRow({ notification }) {
  return <View style={[styles.notification, !notification.is_read && styles.unread]}><Text style={styles.notificationIcon}>🔔</Text><View style={styles.rowCopy}><Text style={styles.notificationText}>{notification.message}</Text><Text style={styles.muted}>{notification.event_title}  ·  {formatDate(notification.timestamp)}</Text></View></View>;
}

function EmptyRow({ text }) { return <View style={styles.empty}><Text style={styles.emptyIcon}>○</Text><Text style={styles.emptyText}>{text}</Text></View>; }
function parseDate(value) { return new Date(String(value).replace(" ", "T")); }
function formatDate(value) { const date = parseDate(value); return Number.isNaN(date.getTime()) ? String(value || "") : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); }
function formatTime(value) { const date = parseDate(`1970-01-01 ${value}`); return Number.isNaN(date.getTime()) ? String(value || "") : date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
function dayOfMonth(value) { const date = parseDate(value); return Number.isNaN(date.getTime()) ? "-" : date.getDate(); }
function month(value) { const date = parseDate(value); return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { month: "short" }).toUpperCase(); }

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { alignSelf: "center", paddingVertical: 20, paddingBottom: 32, width: "100%" },
  loading: { alignItems: "center", backgroundColor: colors.background, flex: 1, justifyContent: "center" },
  loadingText: { color: colors.textMuted, marginTop: 12 },
  header: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between", marginBottom: 20 },
  eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.1, marginBottom: 5 },
  title: { color: colors.text, flexShrink: 1, fontSize: 25, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: 5 },
  bell: { alignItems: "center", backgroundColor: colors.white, borderColor: colors.border, borderRadius: 16, borderWidth: 1, height: 48, justifyContent: "center", width: 48 },
  bellText: { fontSize: 21 },
  bellDot: { backgroundColor: colors.danger, borderColor: colors.white, borderRadius: 5, borderWidth: 2, height: 10, position: "absolute", right: 8, top: 7, width: 10 },
  error: { backgroundColor: "#fef2f2", borderColor: "#fecaca", borderRadius: 12, borderWidth: 1, marginBottom: 16, padding: 12 },
  errorText: { color: colors.danger, fontSize: 13 },
  retry: { color: colors.danger, fontSize: 12, fontWeight: "700", marginTop: 4 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 22 },
  statCard: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 14, borderWidth: 1, minHeight: 112, padding: 14 },
  statIcon: { fontSize: 19, marginBottom: 8 },
  statLabel: { color: colors.textMuted, fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  statValue: { color: colors.text, fontSize: 27, fontWeight: "900", marginTop: 4 },
  danger: { color: colors.danger },
  section: { marginBottom: 22 },
  nextEvent: { borderRadius: 18, padding: 22 },
  nextEyebrow: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "800", letterSpacing: 1, marginBottom: 8 },
  nextTitle: { color: colors.white, fontSize: 22, fontWeight: "900", marginBottom: 10 },
  nextMeta: { color: "rgba(255,255,255,0.92)", fontSize: 13, marginBottom: 5 },
  nextButton: { alignSelf: "flex-start", borderColor: "rgba(255,255,255,0.45)", borderRadius: 10, borderWidth: 1, marginTop: 12, paddingHorizontal: 13, paddingVertical: 10 },
  nextButtonText: { color: colors.white, fontSize: 12, fontWeight: "800" },
  sectionHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 12, marginTop: 2 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: "900" },
  action: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  horizontalList: { gap: 12, paddingBottom: 22 },
  eventCard: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 14, borderWidth: 1, padding: 15, width: 215 },
  sticker: { color: colors.accent, fontSize: 10, fontWeight: "900", marginBottom: 9 },
  eventTitle: { color: colors.text, fontSize: 15, fontWeight: "800", lineHeight: 20, marginBottom: 9 },
  muted: { color: colors.textMuted, fontSize: 11, marginBottom: 4 },
  price: { color: colors.successDark, fontSize: 12, fontWeight: "900", marginTop: 8 },
  weekRow: { alignItems: "center", backgroundColor: colors.white, borderLeftColor: colors.accent, borderLeftWidth: 4, borderRadius: 12, flexDirection: "row", marginBottom: 9, padding: 10 },
  dateBlock: { alignItems: "center", backgroundColor: colors.background, borderRadius: 9, marginRight: 12, paddingHorizontal: 10, paddingVertical: 6 },
  dateDay: { color: colors.text, fontSize: 18, fontWeight: "900" },
  dateMonth: { color: colors.textMuted, fontSize: 9, fontWeight: "800" },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { color: colors.text, fontSize: 13, fontWeight: "800", marginBottom: 4 },
  notification: { alignItems: "flex-start", backgroundColor: colors.white, borderRadius: 12, flexDirection: "row", marginBottom: 7, padding: 12 },
  unread: { backgroundColor: "#fef3c7" },
  notificationIcon: { backgroundColor: "#fce7f3", borderRadius: 9, fontSize: 16, marginRight: 10, padding: 8 },
  notificationText: { color: colors.text, fontSize: 13, lineHeight: 18, marginBottom: 5 },
  empty: { alignItems: "center", backgroundColor: colors.white, borderColor: colors.border, borderRadius: 12, borderWidth: 1, marginBottom: 22, padding: 20 },
  emptyIcon: { color: colors.textLight, fontSize: 25, marginBottom: 5 },
  emptyText: { color: colors.textMuted, fontSize: 13 },
});
