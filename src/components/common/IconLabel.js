import { StyleSheet, Text, View } from "react-native";
import AppIcon from "./AppIcon";

export default function IconLabel({
  icon,
  children,
  color,
  size = 14,
  style,
  textStyle,
}) {
  return (
    <View style={[styles.row, style]}>
      <AppIcon name={icon} size={size} color={color} />
      <Text style={textStyle}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: "center", flexDirection: "row", gap: 5 },
});
