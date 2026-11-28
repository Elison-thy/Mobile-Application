import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";

function getStartTimestamp(eventDate, startTime) {
  if (!eventDate || !startTime) return null;
  const date = String(eventDate).slice(0, 10);
  const time = String(startTime).slice(0, 8);
  const timestamp = new Date(`${date}T${time.length === 5 ? `${time}:00` : time}`).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

function getRemaining(timestamp) {
  const totalSeconds = Math.max(0, Math.floor((timestamp - Date.now()) / 1000));
  return {
    totalSeconds,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

function pad(value) {
  return String(value).padStart(2, "0");
}

export default function CountdownTimer({
  eventDate,
  startTime,
  light = false,
}) {
  const timestamp = getStartTimestamp(eventDate, startTime);
  const [remaining, setRemaining] = useState(() =>
    timestamp ? getRemaining(timestamp) : null,
  );

  useEffect(() => {
    if (!timestamp) {
      setRemaining(null);
      return undefined;
    }

    const update = () => setRemaining(getRemaining(timestamp));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [timestamp]);

  if (!remaining) return null;

  return (
    <View
      accessibilityLabel={
        remaining.totalSeconds === 0
          ? "This event has started"
          : `Event starts in ${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes, and ${remaining.seconds} seconds`
      }
      style={[styles.container, light && styles.containerLight]}
    >
      <Text style={[styles.label, light && styles.textLight]}>
        {remaining.totalSeconds === 0 ? "EVENT STARTED" : "STARTS IN"}
      </Text>
      {remaining.totalSeconds === 0 ? (
        <Text style={[styles.started, light && styles.textLight]}>
          The event has started
        </Text>
      ) : (
        <View style={styles.units}>
          <Unit value={remaining.days} label="DAYS" light={light} />
          <Unit value={remaining.hours} label="HRS" light={light} />
          <Unit value={remaining.minutes} label="MIN" light={light} />
          <Unit value={remaining.seconds} label="SEC" light={light} />
        </View>
      )}
    </View>
  );
}

function Unit({ value, label, light }) {
  return (
    <View style={styles.unit}>
      <Text style={[styles.value, light && styles.textLight]}>
        {pad(value)}
      </Text>
      <Text style={[styles.unitLabel, light && styles.textLight]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "flex-start",
    backgroundColor: "#f1f2ff",
    borderRadius: 12,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  containerLight: { backgroundColor: "rgba(255,255,255,0.16)" },
  label: {
    color: colors.primaryDark,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  units: { flexDirection: "row", gap: 12 },
  unit: { alignItems: "center", minWidth: 29 },
  value: { color: colors.text, fontSize: 17, fontWeight: "900" },
  unitLabel: { color: colors.textMuted, fontSize: 8, fontWeight: "800" },
  started: { color: colors.primaryDark, fontSize: 13, fontWeight: "800" },
  textLight: { color: colors.white },
});
