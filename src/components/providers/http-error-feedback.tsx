"use client";

import { useEffect } from "react";
import { App } from "antd";
import { subscribeHttpErrors } from "@/lib/http/feedback";

export function HttpErrorFeedback() {
  const { message } = App.useApp();

  useEffect(
    () =>
      subscribeHttpErrors((error) => {
        void message.error({
          key: `http-error:${error.message}`,
          content: error.message,
        });
      }),
    [message],
  );

  return null;
}
