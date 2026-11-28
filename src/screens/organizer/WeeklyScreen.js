import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as analyticsApi from "../../api/analytics";
import { colors } from "../../theme";

function mondayOf(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function WeeklyScreen() {
  const [start, setStart] = useState(() => mondayOf(new Date()));
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const startValue = dateKey(start);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await analyticsApi.organizerWeekly(startValue);
      if (!result.ok) throw new Error(result.error);
      setEvents(result.data.events || []);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [startValue]);

  useEffect(() => {
    load();
  }, [load]);

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(date.getDate() + index);
    return date;
  });

  const changeWeek = (amount) =>
    setStart((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + amount * 7);
      return next;
    });

  const weekLabel = `${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${days[6].toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Weekly schedule</Text>
        </View>

        <View style={styles.weekNav}>
          <Pressable onPress={() => changeWeek(-1)} style={styles.navButton}>
            <Text style={styles.navText}>‹</Text>
          </Pressable>
          <Text style={styles.weekLabel}>{weekLabel}</Text>
          <Pressable onPress={() => changeWeek(1)} style={styles.navButton}>
            <Text style={styles.navText}>›</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          days.map((date) => {
            const key = dateKey(date);
            const items = events.filter(
              (event) => String(event.event_date).slice(0, 10) === key,
            );
            return (
              <View key={key} style={styles.dayRow}>
                <View style={styles.date}>
                  <Text style={styles.dayName}>
                    {date
                      .toLocaleDateString(undefined, { weekday: "short" })
                      .toUpperCase()}
                  </Text>
                  <Text style={styles.dayNum}>{date.getDate()}</Text>
                </View>
                <View style={styles.dayEvents}>
                  {items.length ? (
                    items.map((event) => (
                      <View key={event.id} style={styles.event}>
                        <Text style={styles.time}>
                          {String(event.start_time).slice(0, 5)}
                        </Text>
                        <View style={styles.eventCopy}>
                          <Text style={styles.eventName}>{event.title}</Text>
                          <Text style={styles.location}>{event.location}</Text>
                        </View>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.noEvents}>No events</Text>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 36 },
  topNav: {
    backgroundColor: "#1e1b4b",
    borderRadius: 18,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  brand: { color: colors.white, fontSize: 18, fontWeight: "900" },
  heading: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4,
  },
  weekNav: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  navButton: {
    alignItems: "center",
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  navText: { color: colors.primary, fontSize: 27, lineHeight: 30 },
  weekLabel: { color: colors.text, fontSize: 12, fontWeight: "900" },
  dayRow: { flexDirection: "row", minHeight: 74 },
  date: {
    alignItems: "center",
    borderRightColor: colors.border,
    borderRightWidth: 1,
    paddingRight: 13,
    width: 58,
  },
  dayName: { color: colors.textMuted, fontSize: 9, fontWeight: "900" },
  dayNum: { color: colors.text, fontSize: 20, fontWeight: "900", marginTop: 3 },
  dayEvents: { flex: 1, paddingBottom: 12, paddingLeft: 13 },
  noEvents: { color: colors.textMuted, fontSize: 10, paddingTop: 8 },
  event: {
    backgroundColor: colors.white,
    borderLeftColor: colors.primary,
    borderLeftWidth: 3,
    borderRadius: 7,
    flexDirection: "row",
    marginBottom: 6,
    padding: 9,
  },
  time: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "900",
    marginRight: 9,
  },
  eventCopy: { flex: 1 },
  eventName: { color: colors.text, fontSize: 11, fontWeight: "900" },
  location: { color: colors.textMuted, fontSize: 9, marginTop: 3 },
  error: { color: colors.danger },
});
