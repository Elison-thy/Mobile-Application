import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as eventsApi from "../../api/events";
import DateTimeField from "../../components/forms/DateTimeField";
import { colors } from "../../theme";

function todayDate() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function todayStart() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function minimumStartTime() {
  const minimum = new Date();
  const hasPartialMinute = minimum.getSeconds() > 0 || minimum.getMilliseconds() > 0;
  minimum.setSeconds(0, 0);
  if (hasPartialMinute) minimum.setMinutes(minimum.getMinutes() + 1);
  return `${String(minimum.getHours()).padStart(2, "0")}:${String(minimum.getMinutes()).padStart(2, "0")}`;
}

function isPastDateTime(dateValue, timeValue) {
  if (!dateValue || !timeValue) return false;
  const selected = new Date(`${dateValue}T${timeValue}:00`);
  return Number.isNaN(selected.getTime()) || selected <= new Date();
}

function isEndAfterStart(startTime, endTime) {
  return startTime && endTime && endTime > startTime;
}

export default function CreateEventScreen({ navigation }) {
  const [form, setForm] = useState({
    eventName: "",
    description: "",
    eventDate: "",
    startTime: "",
    endTime: "",
    location: "",
  });
  const [saving, setSaving] = useState(false);

  const update = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));

  const updateDate = (eventDate) => {
    setForm((current) => {
      const startIsPast =
        current.startTime && isPastDateTime(eventDate, current.startTime);
      return {
        ...current,
        eventDate,
        startTime: startIsPast ? "" : current.startTime,
        endTime: startIsPast ? "" : current.endTime,
      };
    });
  };

  const updateStartTime = (startTime) => {
    if (isPastDateTime(form.eventDate, startTime)) {
      Alert.alert(
        "Choose a future time",
        "The event start time must be later than the current time.",
      );
      return;
    }

    if (form.endTime && !isEndAfterStart(startTime, form.endTime)) {
      Alert.alert(
        "Update the end time",
        "The event end time must be later than the new start time.",
      );
      update("endTime", "");
    }
    update("startTime", startTime);
  };

  const updateEndTime = (endTime) => {
    if (endTime <= form.startTime) {
      Alert.alert(
        "Choose a later end time",
        "The event end time must be later than its start time.",
      );
      return;
    }
    update("endTime", endTime);
  };

  const submit = async () => {
    if (
      !form.eventName.trim() ||
      !form.eventDate ||
      !form.startTime ||
      !form.endTime ||
      !form.location.trim()
    ) {
      Alert.alert(
        "Missing information",
        "Complete the event name, date, times, and location.",
      );
      return;
    }

    if (form.eventDate < todayDate() || isPastDateTime(form.eventDate, form.startTime)) {
      Alert.alert(
        "Choose a future date and time",
        "The event cannot start before the current date and time.",
      );
      return;
    }

    if (!isEndAfterStart(form.startTime, form.endTime)) {
      Alert.alert(
        "Check the event times",
        "The event end time must be later than its start time.",
      );
      return;
    }

    setSaving(true);
    try {
      const result = await eventsApi.createEvent(form);
      if (!result.ok) throw new Error(result.error || "Could not create event");
      Alert.alert("Event created", "Your event has been added.", [
        {
          text: "Back to dashboard",
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error) {
      Alert.alert("Could not create event", error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Create Event</Text>
        <Text style={styles.subtitle}>
          Publish a new event for participants.
        </Text>

        <Field
          label="Event name"
          value={form.eventName}
          onChangeText={(value) => update("eventName", value)}
          placeholder="e.g. Orientation Jazz"
        />
        <Field
          label="Description"
          value={form.description}
          onChangeText={(value) => update("description", value)}
          placeholder="Tell participants about the event"
          multiline
        />
        <DateTimeField
          label="Event date"
          mode="date"
          value={form.eventDate}
          minimumDate={todayStart()}
          placeholder="Select event date"
          onChange={updateDate}
        />
        <DateTimeField
          label="Start time"
          mode="time"
          value={form.startTime}
          minimumDate={form.eventDate ? new Date(`${form.eventDate}T12:00:00`) : null}
          minimumTime={form.eventDate === todayDate() ? minimumStartTime() : undefined}
          disabled={!form.eventDate}
          placeholder={
            form.eventDate ? "Tap to choose start time" : "Select a date first"
          }
          onChange={updateStartTime}
        />
        <DateTimeField
          label="End time"
          mode="time"
          value={form.endTime}
          minimumDate={form.eventDate ? new Date(`${form.eventDate}T12:00:00`) : null}
          minimumTime={form.startTime || undefined}
          disabled={!form.eventDate || !form.startTime}
          placeholder={
            !form.eventDate
              ? "Select a date first"
              : !form.startTime
                ? "Select a start time first"
                : "Tap to choose end time"
          }
          onChange={updateEndTime}
        />
        <Field
          label="Location"
          value={form.location}
          onChangeText={(value) => update("location", value)}
          placeholder="Venue or address"
        />
        <Pressable
          style={[styles.button, saving && styles.buttonDisabled]}
          onPress={submit}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.buttonText}>Create event</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, multiline, ...props }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        multiline={multiline}
        numberOfLines={multiline ? 4 : 1}
        placeholderTextColor={colors.textLight}
        style={[styles.input, multiline && styles.textarea]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.background, flex: 1 },
  content: { padding: 20, paddingBottom: 36 },
  back: {
    color: colors.primary,
    fontWeight: "800",
    marginBottom: 20,
  },
  title: { color: colors.text, fontSize: 27, fontWeight: "900" },
  subtitle: { color: colors.textMuted, marginBottom: 24, marginTop: 5 },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 11,
    borderWidth: 1,
    color: colors.text,
    padding: 13,
  },
  textarea: { minHeight: 90, textAlignVertical: "top" },
  button: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 11,
    marginTop: 26,
    padding: 15,
  },
  buttonDisabled: { opacity: 0.65 },
  buttonText: { color: colors.white, fontWeight: "900" },
});
