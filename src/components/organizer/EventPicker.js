import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as eventsApi from "../../api/events";
import { colors } from "../../theme";

export default function EventPicker({ value, onChange, initialId, label = "Select event" }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    eventsApi.organizerEvents()
      .then((result) => {
        if (!result.ok) throw new Error(result.error || "Could not load events");
        const items = result.data.events || [];
        setEvents(items);
        const initial = items.find((event) => event.id === initialId);
        if (value == null && (initial || items[0])) onChange(initial || items[0]);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  return <View style={styles.wrap}>
    <Text style={styles.label}>{label}</Text>
    {loading ? <ActivityIndicator color={colors.primary} /> : error ? <Text style={styles.error}>{error}</Text> : events.length === 0 ? <Text style={styles.empty}>Create an event first.</Text> : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.items}>
      {events.map((event) => {
        const selected = (value?.id ?? value) === event.id;
        return <Pressable key={event.id} onPress={() => onChange(event)} style={[styles.item, selected && styles.selected]}>
          <Text numberOfLines={1} style={[styles.name, selected && styles.selectedText]}>{event.title}</Text>
          <Text style={[styles.date, selected && styles.selectedText]}>{String(event.event_date).slice(0, 10)}</Text>
        </Pressable>;
      })}
    </ScrollView>}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 18 },
  label: { color: colors.text, fontSize: 12, fontWeight: "800", marginBottom: 8 },
  items: { gap: 8 },
  item: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 10, borderWidth: 1, maxWidth: 190, minWidth: 110, paddingHorizontal: 12, paddingVertical: 9 },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  name: { color: colors.text, fontSize: 12, fontWeight: "800" },
  date: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  selectedText: { color: colors.white },
  error: { color: colors.danger, fontSize: 12 },
  empty: { color: colors.textMuted, fontSize: 12 },
});