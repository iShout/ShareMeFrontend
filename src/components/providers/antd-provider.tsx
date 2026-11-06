"use client";

import type { ReactNode } from "react";
import { App, ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import { antdTheme } from "@/config/antd-theme";
import { HttpErrorFeedback } from "./http-error-feedback";

dayjs.locale("zh-cn");

export function AntdProvider({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider locale={zhCN} theme={antdTheme}>
      <App message={{ maxCount: 3 }}>
        <HttpErrorFeedback />
        {children}
      </App>
    </ConfigProvider>
  );
}
