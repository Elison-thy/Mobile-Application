import React, { createContext, useContext } from "react";
import { colors, typography, spacing, shadows } from "../theme";

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const theme = { colors, typography, spacing, shadows };
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
