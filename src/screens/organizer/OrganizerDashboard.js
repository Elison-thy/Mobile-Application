import { useCallback, useEffect, useMemo, useState } from "react";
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
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { SafeAreaView } from "react-native-safe-area-context";
import * as analyticsApi from "../../api/analytics";
import { organizerDashboard } from "../../api/dashboard";
import * as notificationsApi from "../../api/notifications";
import * as ticketsApi from "../../api/tickets";
import AppIcon from "../../components/common/AppIcon";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";
import { formatCurrency } from "../../utils/format";

const empty = {
  stats: {
    events: 0,
    tickets: 0,
    revenue: 0,
    participants: 0,
    upcoming: 0,
  },
  recentEvents: [],
};

const chartMonths = 6;

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getWeekStart(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

function getRevenueRange() {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - chartMonths + 1, 1);
  return { start: dateKey(start), end: dateKey(today) };
}

function getMonthData(payments) {
  const today = new Date();
  const months = Array.from({ length: chartMonths }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - chartMonths + 1 + index, 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleDateString(undefined, { month: "short", year: "2-digit" }),
      revenue: 0,
    };
  });
  const byMonth = new Map(months.map((month) => [month.key, month]));

  payments.forEach((payment) => {
    if (payment.status !== "completed") return;
    const month = byMonth.get(String(payment.paid_at || "").slice(0, 7));
    if (month) month.revenue += Number(payment.amount) || 0;
  });

  return months;
}

function requireSuccess(result, fallback) {
  if (!result?.ok) throw new Error(result?.error || fallback);
  return result.data;
}

export default function OrganizerDashboard({ navigation }) {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const viewportWidth = Platform.OS === "web" && width >= 900 ? width - 280 : width;
  const wideLayout = viewportWidth >= 900;
  const metricColumns =
    viewportWidth >= 1100
      ? 5
      : viewportWidth >= 900
        ? 4
        : viewportWidth >= 620
          ? 3
          : viewportWidth >= 360
            ? 2
            : 1;
  const [dashboard, setDashboard] = useState(empty);
  const [weekEvents, setWeekEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [ticketTypes, setTicketTypes] = useState([]);
  const [revenueMonths, setRevenueMonths] = useState([]);
  const [widgetErrors, setWidgetErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    try {
      const response = await organizerDashboard();
      const data = requireSuccess(response, "Could not load organizer dashboard");
      const recentEvents = data.recentEvents || [];
      setDashboard({ ...empty, ...data, recentEvents });
      setError("");

      const weekStart = dateKey(getWeekStart(new Date()));
      const revenueRange = getRevenueRange();
      const [weekResult, notificationResult, earningsResult] =
        await Promise.allSettled([
          analyticsApi.organizerWeekly(weekStart),
          notificationsApi.organizerList(),
          analyticsApi.organizerEarnings(revenueRange),
        ]);
      const nextErrors = {};

      if (weekResult.status === "fulfilled") {
        try {
          setWeekEvents(
            requireSuccess(weekResult.value, "Could not load this week's events")
              .events || [],
          );
        } catch (requestError) {
          nextErrors.week = requestError.message;
          setWeekEvents([]);
        }
      } else {
        nextErrors.week = weekResult.reason?.message || "Could not load this week's events";
        setWeekEvents([]);
      }

      if (notificationResult.status === "fulfilled") {
        try {
          setNotifications(
            requireSuccess(notificationResult.value, "Could not load notifications")
              .notifications || [],
          );
        } catch (requestError) {
          nextErrors.notifications = requestError.message;
          setNotifications([]);
        }
      } else {
        nextErrors.notifications =
          notificationResult.reason?.message || "Could not load notifications";
        setNotifications([]);
      }

      if (earningsResult.status === "fulfilled") {
        try {
          const earnings = requireSuccess(
            earningsResult.value,
            "Could not load revenue history",
          );
          setRevenueMonths(getMonthData(earnings.payments || []));
        } catch (requestError) {
          nextErrors.revenue = requestError.message;
          setRevenueMonths([]);
        }
      } else {
        nextErrors.revenue =
          earningsResult.reason?.message || "Could not load revenue history";
        setRevenueMonths([]);
      }

      const typeResults = await Promise.allSettled(
        recentEvents.map((event) => ticketsApi.organizerTicketTypes(event.id)),
      );
      const loadedTypes = [];
      typeResults.forEach((result) => {
        if (result.status !== "fulfilled") {
          nextErrors.ticketTypes = "Could not load ticket types";
          return;
        }
        try {
          const types = requireSuccess(result.value, "Could not load ticket types")
            .ticketTypes || [];
          loadedTypes.push(...types);
        } catch (requestError) {
          nextErrors.ticketTypes = requestError.message;
        }
      });
      setTicketTypes(
        loadedTypes
          .filter((type) => type.active)
          .sort((a, b) => Number(b.quantity_sold) - Number(a.quantity_sold))
          .slice(0, 5),
      );
      setWidgetErrors(nextErrors);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Could not load dashboard",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => load());
    load();
    return unsubscribe;
  }, [load, navigation]);

  const stats = dashboard.stats || empty.stats;
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Organizer";
  const panelLayout = wideLayout ? styles.panelRowWide : null;
  const revenueRange = useMemo(() => {
    if (!revenueMonths.length) return "";
    return `${revenueMonths[0].label} – ${revenueMonths[revenueMonths.length - 1].label}`;
  }, [revenueMonths]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.muted}>Loading organizer dashboard...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={colors.primary}
          />
        }
      >
        <View style={[styles.header, wideLayout && styles.headerWide]}>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>
              Welcome back, <Text style={styles.name}>{firstName}</Text> 👋
            </Text>
            <Text style={styles.muted}>
              Here&apos;s what&apos;s happening with your events today.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate("CreateEvent")}
            style={styles.createButton}
          >
            <AppIcon name="sparkles" size={16} color={colors.white} />
            <Text style={styles.createButtonText}>Create New Event</Text>
          </Pressable>
        </View>

        {error ? (
          <Pressable onPress={() => load()} style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.errorHint}>Tap to retry</Text>
          </Pressable>
        ) : null}

        <View style={styles.metrics}>
          <MetricCard
            columns={metricColumns}
            icon="calendar"
            label="Total Events"
            value={stats.events}
            color="#8b5cf6"
            badge={Number(stats.events) > 0 ? "Active" : null}
          />
          <MetricCard
            columns={metricColumns}
            icon="people"
            label="Total Participants"
            value={stats.participants}
            color="#06b6d4"
          />
          <MetricCard
            columns={metricColumns}
            icon="ticket"
            label="Tickets Sold"
            value={stats.tickets}
            color="#ec4899"
          />
          <MetricCard
            columns={metricColumns}
            icon="money"
            label="Total Earnings"
            value={formatCurrency(stats.revenue)}
            color="#10b981"
          />
          <MetricCard
            columns={metricColumns}
            icon="star"
            label="Average Rating"
            value="—"
            color="#f59e0b"
          />
        </View>

        <View style={[styles.panelRow, panelLayout]}>
          <Panel
            title="Revenue Trend"
            icon="chart"
            action="View details →"
            onAction={() => navigation.navigate("Earnings")}
            style={styles.revenuePanel}
          >
            {widgetErrors.revenue ? (
              <WidgetError message={widgetErrors.revenue} />
            ) : (
              <RevenueChart data={revenueMonths} range={revenueRange} />
            )}
          </Panel>

          <Panel
            title="This Week"
            icon="calendar"
            action="See all →"
            onAction={() => navigation.navigate("Weekly")}
            style={styles.weekPanel}
          >
            {widgetErrors.week ? (
              <WidgetError message={widgetErrors.week} />
            ) : weekEvents.length ? (
              <View style={styles.weekList}>
                {weekEvents.slice(0, 3).map((event) => (
                  <Pressable
                    key={event.id}
                    onPress={() =>
                      navigation.navigate("ManageTickets", {
                        eventId: event.id,
                      })
                    }
                    style={styles.weekEvent}
                  >
                    <View style={styles.weekDate}>
                      <Text style={styles.weekDateDay}>
                        {day(event.event_date)}
                      </Text>
                      <Text style={styles.weekDateMonth}>
                        {month(event.event_date)}
                      </Text>
                    </View>
                    <View style={styles.eventCopy}>
                      <Text numberOfLines={1} style={styles.eventTitle}>
                        {event.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.eventMeta}>
                        {event.location}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : (
              <EmptyState
                icon="calendar"
                message="No events this week."
                action="Create one now →"
                onAction={() => navigation.navigate("CreateEvent")}
              />
            )}
          </Panel>
        </View>

        <Panel
          title="My Events"
          icon="calendar"
          action="Manage all →"
          onAction={() => navigation.navigate("Events")}
          style={styles.eventsPanel}
        >
          {dashboard.recentEvents.length ? (
            <View style={styles.eventsList}>
              {dashboard.recentEvents.map((event) => (
                <Pressable
                  key={event.id}
                  onPress={() =>
                    navigation.navigate("ManageTickets", {
                      eventId: event.id,
                    })
                  }
                  style={styles.eventRow}
                >
                  <View style={styles.eventDate}>
                    <Text style={styles.eventDateDay}>
                      {day(event.event_date)}
                    </Text>
                    <Text style={styles.eventDateMonth}>
                      {month(event.event_date)}
                    </Text>
                  </View>
                  <View style={styles.eventCopy}>
                    <Text numberOfLines={1} style={styles.eventTitle}>
                      {event.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.eventMeta}>
                      {event.location}
                    </Text>
                    <Text style={styles.eventMeta}>
                      {Number(event.tickets) || 0} tickets ·{" "}
                      {formatCurrency(event.revenue)}
                    </Text>
                  </View>
                  <AppIcon name="chart" size={18} color={colors.primary} />
                </Pressable>
              ))}
            </View>
          ) : (
            <EmptyState
              icon="calendar"
              message="You haven't created any events yet."
              action="Create your first event →"
              onAction={() => navigation.navigate("CreateEvent")}
            />
          )}
        </Panel>

        <View style={[styles.panelRow, panelLayout]}>
          <Panel
            title="Top Ticket Types"
            icon="ticket"
            action="Manage →"
            onAction={() => navigation.navigate("Events")}
            style={styles.lowerPanel}
          >
            {widgetErrors.ticketTypes ? (
              <WidgetError message={widgetErrors.ticketTypes} />
            ) : ticketTypes.length ? (
              <View style={styles.ticketList}>
                {ticketTypes.map((type) => (
                  <View key={type.id} style={styles.ticketRow}>
                    <View style={styles.ticketIcon}>
                      <AppIcon
                        name="ticket"
                        size={16}
                        color={colors.accent}
                      />
                    </View>
                    <View style={styles.eventCopy}>
                      <Text numberOfLines={1} style={styles.eventTitle}>
                        {type.name}
                      </Text>
                      <Text style={styles.eventMeta}>
                        {formatCurrency(type.price)}
                      </Text>
                    </View>
                    <Text style={styles.ticketSold}>
                      {Number(type.quantity_sold) || 0} sold
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <EmptyState
                icon="ticket"
                message="No ticket types yet."
                action="Set up tickets →"
                onAction={() => navigation.navigate("Events")}
              />
            )}
          </Panel>

          <Panel
            title="Recent Notifications"
            icon="bell"
            action="Send new →"
            onAction={() => navigation.navigate("Notify")}
            style={styles.lowerPanel}
          >
            {widgetErrors.notifications ? (
              <WidgetError message={widgetErrors.notifications} />
            ) : notifications.length ? (
              <View style={styles.notificationList}>
                {notifications.slice(0, 3).map((notification) => (
                  <Pressable
                    key={notification.id}
                    onPress={() =>
                      navigation.navigate("OrganizerNotifications")
                    }
                    style={styles.notificationRow}
                  >
                    <View style={styles.notificationIcon}>
                      <AppIcon name="bell" size={16} color="#f59e0b" />
                    </View>
                    <View style={styles.eventCopy}>
                      <Text numberOfLines={2} style={styles.notificationText}>
                        {notification.message}
                      </Text>
                      <Text numberOfLines={1} style={styles.eventMeta}>
                        {notification.event_title} ·{" "}
                        {formatDate(notification.timestamp)}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : (
              <EmptyState
                icon="bell"
                message="No notifications yet."
                action="Send an update →"
                onAction={() => navigation.navigate("Notify")}
              />
            )}
          </Panel>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MetricCard({ icon, label, value, color, badge, columns }) {
  const width =
    columns >= 5
      ? "18.5%"
      : columns === 4
        ? "23.5%"
        : columns === 3
          ? "31.8%"
          : columns === 2
            ? "48%"
            : "100%";
  return (
    <View
      style={[
        styles.metricCard,
        { width },
        { borderTopColor: color },
      ]}
    >
      <View style={styles.metricTop}>
        <View style={[styles.metricIcon, { backgroundColor: `${color}14` }]}>
          <AppIcon name={icon} size={17} color={color} />
        </View>
        {badge ? (
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.metricValue}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </Text>
      <Text numberOfLines={1} style={styles.metricLabel}>
        {label}
      </Text>
    </View>
  );
}

function Panel({ title, icon, action, onAction, style, children }) {
  return (
    <View style={[styles.panel, style]}>
      <View style={styles.panelHeader}>
        <View style={styles.panelTitleGroup}>
          <AppIcon name={icon} size={15} color={colors.primary} />
          <Text style={styles.panelTitle}>{title}</Text>
        </View>
        {action ? (
          <Pressable
            onPress={onAction}
            accessibilityRole="button"
            style={styles.panelAction}
          >
            <Text style={styles.panelActionText}>{action}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function RevenueChart({ data, range }) {
  const values = data.map((item) => item.revenue);
  const maximum = Math.max(...values, 0);
  const scale = maximum || 1;
  const points = data.map((item, index) => {
    const x = 20 + (index * 600) / Math.max(data.length - 1, 1);
    const y = 138 - (item.revenue / scale) * 112;
    return { ...item, x, y };
  });
  const pointsString = points.map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <View style={styles.chart}>
      {range ? <Text style={styles.chartRange}>{range}</Text> : null}
      {data.length ? (
        <>
          <View style={styles.chartPlot}>
            <View style={styles.chartScale}>
              {[1, 0.75, 0.5, 0.25, 0].map((fraction) => (
                <Text key={fraction} style={styles.chartScaleLabel}>
                  {formatCompactCurrency(maximum * fraction)}
                </Text>
              ))}
            </View>
            <Svg
              accessibilityLabel="Monthly revenue chart"
              height="100%"
              preserveAspectRatio="none"
              viewBox="0 0 640 160"
              width="100%"
            >
              {[26, 54, 82, 110, 138].map((y) => (
                <Line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="640"
                  y2={y}
                  stroke="#edf1f7"
                  strokeWidth="1"
                />
              ))}
              <Polyline
                fill="none"
                points={pointsString}
                stroke={colors.primaryLight}
                strokeWidth="3"
              />
              {points.map((point) => (
                <Circle
                  key={point.key}
                  cx={point.x}
                  cy={point.y}
                  fill={colors.white}
                  r="4"
                  stroke={colors.primaryLight}
                  strokeWidth="2"
                />
              ))}
            </Svg>
          </View>
          <View style={styles.chartLabels}>
            {data.map((item) => (
              <Text key={item.key} numberOfLines={1} style={styles.chartLabel}>
                {item.label}
              </Text>
            ))}
          </View>
        </>
      ) : (
        <View style={styles.chartEmpty}>
          <Text style={styles.eventMeta}>Revenue history is unavailable.</Text>
        </View>
      )}
    </View>
  );
}

function EmptyState({ icon, message, action, onAction }) {
  return (
    <View style={styles.emptyState}>
      <AppIcon name={icon} size={28} color="#cbd5e1" />
      <Text style={styles.emptyText}>{message}</Text>
      {action ? (
        <Pressable onPress={onAction}>
          <Text style={styles.emptyAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function WidgetError({ message }) {
  return <Text style={styles.widgetError}>{message}</Text>;
}

function formatCompactCurrency(value) {
  return formatCurrency(value);
}

function parsedDate(value) {
  return new Date(String(value || "").replace(" ", "T"));
}

function day(value) {
  const date = parsedDate(value);
  return Number.isNaN(date.getTime()) ? "—" : date.getDate();
}

function month(value) {
  const date = parsedDate(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(undefined, { month: "short" }).toUpperCase();
}

function formatDate(value) {
  const date = parsedDate(value);
  return Number.isNaN(date.getTime())
    ? String(value || "")
    : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f1f5f9" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f1f5f9",
  },
  content: {
    width: "100%",
    maxWidth: 1240,
    alignSelf: "center",
    padding: 20,
    paddingBottom: 36,
  },
  header: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 16,
    marginBottom: 18,
  },
  headerWide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerCopy: { flex: 1, minWidth: 0 },
  title: { color: colors.text, fontSize: 24, fontWeight: "900" },
  name: { color: colors.primary, fontWeight: "900" },
  muted: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  createButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 9,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  createButtonText: { color: colors.white, fontSize: 12, fontWeight: "800" },
  error: {
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 14,
    padding: 12,
  },
  errorText: { color: colors.danger, fontSize: 12 },
  errorHint: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 4,
  },
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  metricCard: {
    minHeight: 112,
    backgroundColor: colors.white,
    borderColor: "#e8edf4",
    borderTopColor: colors.primary,
    borderTopWidth: 3,
    borderRadius: 12,
    padding: 13,
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  metricTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metricIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  activeBadge: {
    backgroundColor: "#ecfdf5",
    borderRadius: 20,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  activeBadgeText: { color: "#059669", fontSize: 9, fontWeight: "800" },
  metricValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900",
    marginTop: 8,
  },
  metricLabel: { color: colors.textMuted, fontSize: 10, marginTop: 2 },
  panelRow: { gap: 12, marginBottom: 14 },
  panelRowWide: { flexDirection: "row", alignItems: "stretch" },
  panel: {
    backgroundColor: colors.white,
    borderColor: "#e8edf4",
    borderWidth: 1,
    borderRadius: 13,
    padding: 15,
    shadowColor: "#0f172a",
    shadowOpacity: 0.035,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  panelHeader: {
    minHeight: 23,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  panelTitleGroup: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  panelTitle: { color: colors.text, fontSize: 13, fontWeight: "900" },
  panelAction: { paddingVertical: 3, paddingLeft: 8 },
  panelActionText: { color: colors.primary, fontSize: 10, fontWeight: "800" },
  revenuePanel: { flex: 1, minWidth: 0, minHeight: 220, marginBottom: 14 },
  weekPanel: { width: 265, minHeight: 220, marginBottom: 14 },
  eventsPanel: { marginBottom: 14 },
  lowerPanel: { flex: 1, minHeight: 200 },
  chart: { flex: 1 },
  chartRange: {
    color: colors.textLight,
    fontSize: 9,
    marginBottom: 4,
    textAlign: "right",
  },
  chartPlot: { height: 148, flexDirection: "row", alignItems: "stretch" },
  chartScale: {
    width: 38,
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  chartScaleLabel: { color: colors.textLight, fontSize: 8 },
  chartLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginLeft: 38,
    marginTop: 3,
  },
  chartLabel: { color: colors.textLight, fontSize: 8 },
  chartEmpty: { flex: 1, minHeight: 145, alignItems: "center", justifyContent: "center" },
  weekList: { gap: 10 },
  weekEvent: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
    gap: 9,
  },
  weekDate: {
    width: 39,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f1f2ff",
    borderRadius: 9,
  },
  weekDateDay: { color: colors.primaryDark, fontSize: 16, fontWeight: "900" },
  weekDateMonth: { color: colors.primaryDark, fontSize: 8, fontWeight: "800" },
  eventCopy: { flex: 1, minWidth: 0 },
  eventTitle: { color: colors.text, fontSize: 12, fontWeight: "800" },
  eventMeta: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  emptyState: {
    flex: 1,
    minHeight: 128,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 14,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 8,
    textAlign: "center",
  },
  emptyAction: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "800",
    marginTop: 3,
    textAlign: "center",
  },
  eventsList: { gap: 8 },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: "#fbfcfe",
    borderColor: "#eef2f7",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  eventDate: {
    width: 43,
    height: 45,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f1f2ff",
    borderRadius: 9,
  },
  eventDateDay: { color: colors.primaryDark, fontSize: 18, fontWeight: "900" },
  eventDateMonth: { color: colors.primaryDark, fontSize: 8, fontWeight: "800" },
  ticketList: { gap: 10 },
  ticketRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  ticketIcon: {
    width: 31,
    height: 31,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff1f7",
    borderRadius: 9,
  },
  ticketSold: { color: colors.textMuted, fontSize: 10, fontWeight: "700" },
  notificationList: { gap: 11 },
  notificationRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  notificationIcon: {
    width: 31,
    height: 31,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fffbeb",
    borderRadius: 9,
  },
  notificationText: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "700",
    lineHeight: 14,
  },
  widgetError: {
    color: colors.danger,
    fontSize: 11,
    paddingVertical: 18,
    textAlign: "center",
  },
});
