import { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import AppIcon from "../common/AppIcon";
import { colors } from "../../theme";

function parseValue(value, mode, minimumDate) {
  if (mode === "date" && /^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }

  if (mode === "time" && /^\d{2}:\d{2}$/.test(value || "")) {
    const [hours, minutes] = value.split(":").map(Number);
    const date = minimumDate ? new Date(minimumDate) : new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  if (mode === "time" && minimumDate) {
    const date = new Date(minimumDate);
    date.setHours(9, 0, 0, 0);
    return date;
  }

  return new Date();
}

function formatValue(value, mode) {
  if (!value) return "";
  if (mode === "date") {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day, 12);
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatSelectedDate(date, mode) {
  if (mode === "date") {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export default function DateTimeField({
  label,
  mode,
  value,
  minimumDate,
  minimumTime,
  disabled = false,
  placeholder,
  onChange,
}) {
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState(() =>
    parseValue(value, mode, minimumDate),
  );
  const pickerValue = parseValue(value, mode, minimumDate);
  const isDate = mode === "date";
  const icon = isDate ? "calendar" : "clock";

  if (Platform.OS === "web") {
    return (
      <View>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          disabled={disabled}
          min={
            isDate && minimumDate
              ? formatSelectedDate(minimumDate, "date")
              : minimumTime
          }
          onChangeText={onChange}
          placeholder={placeholder}
          style={[styles.field, styles.webInput, disabled && styles.fieldDisabled]}
          type={isDate ? "date" : "time"}
          value={value}
        />
      </View>
    );
  }

  const open = () => {
    setDraft(pickerValue);
    setVisible(true);
  };

  const handleChange = (event, selectedDate) => {
    if (Platform.OS === "android") {
      setVisible(false);
      if (event.type === "set" && selectedDate) {
        onChange(formatSelectedDate(selectedDate, mode));
      }
      return;
    }

    if (selectedDate) setDraft(selectedDate);
  };

  const saveDraft = () => {
    onChange(formatSelectedDate(draft, mode));
    setVisible(false);
  };

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={open}
        style={[styles.field, disabled && styles.fieldDisabled]}
      >
        <Text style={[styles.value, !value && styles.placeholder]}>
          {formatValue(value, mode) || placeholder}
        </Text>
        <AppIcon
          name={icon}
          size={19}
          color={disabled ? colors.textLight : colors.primary}
        />
      </Pressable>

      {visible && Platform.OS === "android" ? (
        <DateTimePicker
          value={pickerValue}
          mode={mode}
          display="default"
          minimumDate={isDate ? minimumDate : undefined}
          onChange={handleChange}
        />
      ) : null}

      {Platform.OS === "ios" ? (
        <Modal
          animationType="fade"
          transparent
          visible={visible}
          onRequestClose={() => setVisible(false)}
        >
          <View style={styles.backdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Pressable onPress={() => setVisible(false)} hitSlop={10}>
                  <Text style={styles.cancel}>Cancel</Text>
                </Pressable>
                <Text style={styles.modalTitle}>{label}</Text>
                <Pressable onPress={saveDraft} hitSlop={10}>
                  <Text style={styles.done}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={draft}
                mode={mode}
                display={isDate ? "inline" : "spinner"}
                minimumDate={isDate ? minimumDate : undefined}
                onChange={handleChange}
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 6,
    marginTop: 12,
  },
  field: {
    minHeight: 48,
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 13,
  },
  fieldDisabled: { backgroundColor: "#f1f5f9" },
  webInput: { boxSizing: "border-box", width: "100%" },
  value: { color: colors.text, flex: 1, fontSize: 14 },
  placeholder: { color: colors.textLight },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.4)",
  },
  modalCard: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingBottom: 24,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  modalHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 5,
  },
  modalTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  cancel: { color: colors.textMuted, fontSize: 14 },
  done: { color: colors.primary, fontSize: 14, fontWeight: "800" },
  iosPicker: { alignSelf: "center" },
});
