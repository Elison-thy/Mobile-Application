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
import * as stickerApi from "../../api/stickers";
import AppIcon from "../../components/common/AppIcon";
import EventPicker from "../../components/organizer/EventPicker";
import { colors } from "../../theme";

export default function StickersScreen({ route }) {
  const [event, setEvent] = useState(null);
  const [stickers, setStickers] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!event?.id) return;
    setLoading(true);
    try {
      const result = await stickerApi.organizerEventStickers(event.id);
      if (!result.ok) throw new Error(result.error);
      setStickers(result.data.stickers || []);
    } catch (error) {
      Alert.alert("Could not load stickers", error.message);
    } finally {
      setLoading(false);
    }
  }, [event?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (sticker) => {
    try {
      const result = await stickerApi.toggleSticker(event.id, sticker.id);
      if (!result.ok) throw new Error(result.error);
      setStickers((items) =>
        items.map((item) =>
          item.id === sticker.id ? { ...item, attached: !item.attached } : item,
        ),
      );
    } catch (error) {
      Alert.alert("Could not update sticker", error.message);
    }
  };

  const attached = stickers.filter((sticker) => sticker.attached);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Event stickers</Text>
        </View>

        <Text style={styles.subtitle}>
          Choose the badges shown on your event
        </Text>

        <EventPicker
          value={event}
          initialId={route.params?.eventId}
          onChange={setEvent}
        />

        <View style={styles.preview}>
          <Text style={styles.previewLabel}>LIVE PREVIEW</Text>
          <Text style={styles.eventName}>{event?.title || "Your event"}</Text>
          <View style={styles.badges}>
            {attached.length ? (
              attached.map((sticker) => (
                <View
                  key={sticker.id}
                  style={[
                    styles.badge,
                    { backgroundColor: sticker.color || colors.primary },
                  ]}
                >
                  <AppIcon
                    name={sticker.icon || "star"}
                    size={13}
                    color={colors.white}
                  />
                  <Text style={styles.badgeName}>{sticker.name}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.emptyPreview}>No stickers attached</Text>
            )}
          </View>
        </View>

        <Text style={styles.heading}>Available stickers</Text>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : stickers.length ? (
          <View style={styles.grid}>
            {stickers.map((sticker) => (
              <Pressable
                key={sticker.id}
                onPress={() => toggle(sticker)}
                style={[
                  styles.sticker,
                  sticker.attached && styles.stickerSelected,
                ]}
              >
                <AppIcon
                  name={sticker.icon || "star"}
                  size={24}
                  color={colors.primary}
                />
                <Text style={styles.stickerName}>{sticker.name}</Text>
                <Text style={styles.muted}>
                  {sticker.attached
                    ? "Attached · tap to remove"
                    : "Tap to attach"}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={styles.muted}>No stickers are configured.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 32 },
  topNav: {
    backgroundColor: "#1e1b4b",
    borderRadius: 18,
    marginBottom: 18,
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
  preview: {
    backgroundColor: "#fff",
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  previewLabel: {
    color: colors.primary,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  eventName: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
    marginTop: 8,
  },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 13 },
  badge: {
    alignItems: "center",
    borderRadius: 6,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  badgeName: { color: colors.white, fontSize: 9, fontWeight: "900" },
  emptyPreview: { color: colors.textMuted, fontSize: 11 },
  heading: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
    marginBottom: 10,
    marginTop: 21,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  sticker: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: "47%",
    padding: 12,
    flexGrow: 1,
  },
  stickerSelected: { borderColor: colors.primary, borderWidth: 2 },
  stickerName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "900",
    marginTop: 6,
  },
  muted: { color: colors.textMuted, fontSize: 10, marginTop: 4 },
});
