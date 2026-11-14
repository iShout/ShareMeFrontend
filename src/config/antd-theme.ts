import type { ThemeConfig } from "antd";
import type { CSSProperties } from "react";

const colors = {
  background: "#fffcf8",
  navigation: "#f8f6f3",
  surface: "#ffffff",
  border: "#e7e0d7",
  navigationHover: "#f0ebe5",
  selected: "#f7e6e1",
  primary: "#b7453d",
  accent: "#9f3731",
  foreground: "#24282b",
  muted: "#6e665f",
};

export const themeStyle: CSSProperties & Record<`--${string}`, string> = {
  "--background": colors.background,
  "--navigation": colors.navigation,
  "--surface": colors.surface,
  "--divider": colors.border,
  "--navigation-hover": colors.navigationHover,
  "--selected": colors.selected,
  "--primary": colors.primary,
  "--accent": colors.accent,
  "--foreground": colors.foreground,
  "--muted": colors.muted,
};

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: colors.primary,
    colorPrimaryBg: colors.selected,
    colorPrimaryText: colors.accent,
    colorBgLayout: colors.background,
    colorBgContainer: colors.surface,
    colorBgElevated: colors.background,
    colorBorder: colors.border,
    colorBorderSecondary: colors.border,
    colorText: colors.foreground,
    colorTextSecondary: colors.muted,
    colorTextPlaceholder: colors.muted,
    borderRadius: 6,
    fontFamily: "Arial, Helvetica, sans-serif",
  },
};
