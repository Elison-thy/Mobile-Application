import { Platform } from "react-native";
export default {
  sm: Platform.select({
    ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
    android: { elevation: 1 },
    web: { boxShadow: "0px 1px 2px rgba(15, 23, 42, 0.05)" },
  }),
  md: Platform.select({
    ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 },
    android: { elevation: 3 },
    web: { boxShadow: "0px 4px 8px rgba(15, 23, 42, 0.08)" },
  }),
  lg: Platform.select({
    ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.12, shadowRadius: 20 },
    android: { elevation: 6 },
    web: { boxShadow: "0px 10px 20px rgba(15, 23, 42, 0.12)" },
  }),
};
