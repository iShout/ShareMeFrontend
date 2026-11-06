import type { ThemeConfig } from "antd";

/** ShareMe Figma 8:1260：认证区域局部主题，不影响其他页面。 */
export const authTheme: ThemeConfig = {
  token: {
    colorPrimary: "#da4f49",
    colorText: "#24282b",
    colorTextSecondary: "#767a7d",
    colorTextPlaceholder: "#767a7d",
    colorFillTertiary: "#f7f8f8",
    colorBgContainer: "#ffffff",
    fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
    fontSize: 15,
    controlHeight: 48,
    borderRadius: 24,
    borderRadiusLG: 20,
  },
  components: {
    Input: {
      activeBg: "#f7f8f8",
      hoverBg: "#f7f8f8",
      activeBorderColor: "#da4f49",
      hoverBorderColor: "#da4f49",
      paddingInline: 20,
      inputFontSize: 15,
    },
    Button: { primaryShadow: "none", fontWeight: 600 },
    Modal: { titleFontSize: 22, titleLineHeight: 1.5 },
  },
};
