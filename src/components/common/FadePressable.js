import { Pressable } from "react-native";

export default function FadePressable({ children, style, ...props }) {
  return (
    <Pressable
      {...props}
      style={({ pressed }) => [style, pressed && { opacity: 0.65 }]}
    >
      {children}
    </Pressable>
  );
}
