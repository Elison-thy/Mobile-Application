import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as feedbackApi from "../../api/feedback";
import EventPicker from "../../components/organizer/EventPicker";
import { colors } from "../../theme";
import { shareCsv, toCsv } from "../../utils/organizerExport";

export default function FeedbackScreen({ route }) {
  const [event, setEvent] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!event?.id) return;
    setLoading(true);
    try {
      const result = await feedbackApi.organizerFeedback(event.id);
      if (!result.ok) throw new Error(result.error);
      setFeedback(result.data.feedback || []);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [event?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const average = feedback.length
    ? feedback.reduce((sum, item) => sum + Number(item.rating || 0), 0) /
      feedback.length
    : 0;

  const exportCsv = async () => {
    try {
      await shareCsv(
        `${event.title} feedback`,
        toCsv(
          ["Rating", "Participant", "Date", "Feedback"],
          feedback.map((item) => [
            item.rating,
            item.participant_name,
            item.date,
            item.text,
          ]),
        ),
      );
    } catch (shareError) {
      Alert.alert("Export failed", shareError.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Event feedback</Text>
        </View>

        <Text style={styles.subtitle}>
          Ratings and comments from participants
        </Text>
        <EventPicker
          value={event}
          initialId={route.params?.eventId}
          onChange={setEvent}
        />

        {event ? (
          <View style={styles.summary}>
            <View>
              <Text style={styles.summaryLabel}>AVERAGE RATING</Text>
              <Text style={styles.rating}>{average.toFixed(1)} / 5</Text>
            </View>
            <Text style={styles.count}>
              {feedback.length} response{feedback.length === 1 ? "" : "s"}
            </Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <Text style={styles.heading}>Responses</Text>
          <Pressable
            disabled={!feedback.length}
            onPress={exportCsv}
            style={[styles.export, !feedback.length && styles.disabled]}
          >
            <Text style={styles.exportText}>Export CSV</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : feedback.length ? (
          feedback.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>{item.participant_name}</Text>
                <Text style={styles.stars}>
                  {"★".repeat(Number(item.rating || 0))}
                  {"☆".repeat(5 - Number(item.rating || 0))}
                </Text>
              </View>
              <Text style={styles.date}>
                {String(item.date || "").slice(0, 10)}
              </Text>
              <Text style={styles.body}>
                {item.text || "No written comment."}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>
            {event
              ? "No feedback has been submitted for this event."
              : "Select an event to view its feedback."}
          </Text>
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
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 20,
    marginTop: 5,
  },
  summary: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
    padding: 18,
  },
  summaryLabel: { color: "#dbeafe", fontSize: 10, fontWeight: "900" },
  rating: {
    color: colors.white,
    fontSize: 27,
    fontWeight: "900",
    marginTop: 4,
  },
  count: { color: colors.white, fontSize: 12, fontWeight: "800" },
  row: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  heading: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
    marginBottom: 10,
  },
  export: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  exportText: { color: colors.primary, fontSize: 10, fontWeight: "900" },
  disabled: { opacity: 0.4 },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 9,
    padding: 14,
  },
  name: { color: colors.text, fontSize: 13, fontWeight: "900" },
  stars: { color: "#c17a1b", fontSize: 15 },
  date: { color: colors.textMuted, fontSize: 10, marginTop: 4 },
  body: { color: colors.text, fontSize: 12, lineHeight: 18, marginTop: 10 },
  error: { color: colors.danger },
  empty: { color: colors.textMuted, paddingVertical: 25, textAlign: "center" },
});
