import type { ThemeConfig } from "antd";

/** 认证表单在全站配色上使用独立的字号与控件尺寸。 */
export const authTheme: ThemeConfig = {
  token: {
    fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
    fontSize: 15,
    controlHeight: 48,
    borderRadius: 24,
    borderRadiusLG: 20,
  },
  components: {
    Input: {
      paddingInline: 20,
      inputFontSize: 15,
    },
    Button: { primaryShadow: "none", fontWeight: 600 },
    Modal: { titleFontSize: 22, titleLineHeight: 1.5 },
  },
};
