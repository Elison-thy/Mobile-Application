import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as notificationsApi from "../../api/notifications";
import EventPicker from "../../components/organizer/EventPicker";
import { colors } from "../../theme";

const templates = [
  {
    name: "Event reminder",
    text: "A reminder that {event} is coming up. We look forward to seeing you!",
  },
  {
    name: "Schedule update",
    text: "There has been an update to {event}. Please check the event details before you arrive.",
  },
  {
    name: "Thank you",
    text: "Thank you for joining us at {event}. We appreciate your support!",
  },
];

export default function NotifyScreen({ route }) {
  const [event, setEvent] = useState(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const chooseTemplate = (template) =>
    setMessage(
      template.text.replaceAll("{event}", event?.title || "our event"),
    );

  const send = async () => {
    if (!event)
      return Alert.alert(
        "Select an event",
        "Choose the event whose participants should be notified.",
      );
    if (!message.trim())
      return Alert.alert(
        "Write a message",
        "Enter the notification message first.",
      );
    setSending(true);
    try {
      const result = await notificationsApi.sendOrganizerNotification(
        event.id,
        message.trim(),
      );
      if (!result.ok) throw new Error(result.error);
      Alert.alert(
        "Notification sent",
        "The message was saved for this event's participants.",
      );
      setMessage("");
    } catch (error) {
      Alert.alert("Could not send notification", error.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Send notification</Text>
        </View>

        <Text style={styles.subtitle}>
          Send an event update to its registered participants
        </Text>
        <EventPicker
          value={event}
          initialId={route.params?.eventId}
          onChange={setEvent}
        />

        <Text style={styles.heading}>Templates</Text>
        <View style={styles.templates}>
          {templates.map((template) => (
            <Pressable
              key={template.name}
              onPress={() => chooseTemplate(template)}
              style={styles.template}
            >
              <Text style={styles.templateText}>{template.name}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Message</Text>
        <TextInput
          multiline
          value={message}
          onChangeText={setMessage}
          placeholder="Write an update for registered participants"
          placeholderTextColor={colors.textLight}
          style={styles.input}
        />

        <Text style={styles.heading}>Preview</Text>
        <View style={styles.preview}>
          <Text style={styles.previewTitle}>
            {event?.title || "Event update"}
          </Text>
          <Text style={styles.previewText}>
            {message || "Your notification preview will appear here."}
          </Text>
        </View>

        <Pressable
          disabled={sending || !event}
          onPress={send}
          style={[styles.send, (!event || sending) && styles.disabled]}
        >
          {sending ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.sendText}>Send notification</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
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
  subtitle: { color: colors.textMuted, fontSize: 12, marginBottom: 18 },
  template: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  templateText: { color: colors.primary, fontSize: 10, fontWeight: "900" },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 7,
    marginTop: 16,
  },
  input: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    minHeight: 125,
    padding: 13,
    textAlignVertical: "top",
  },
  preview: {
    backgroundColor: "#eef2ff",
    borderLeftColor: colors.primary,
    borderLeftWidth: 4,
    borderRadius: 12,
    padding: 14,
  },
  previewTitle: { color: colors.text, fontSize: 13, fontWeight: "900" },
  previewText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
  },
  send: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    marginTop: 20,
    padding: 15,
  },
  sendText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  disabled: { opacity: 0.5 },
  heading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 9,
    marginTop: 16,
  },
  templates: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
