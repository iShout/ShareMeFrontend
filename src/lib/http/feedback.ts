import type { HttpError } from "./error";

type HttpErrorListener = (error: HttpError) => void;

const listeners = new Set<HttpErrorListener>();

/** 由全局客户端 Provider 订阅，避免请求层直接依赖 antd 的静态 API。 */
export function subscribeHttpErrors(listener: HttpErrorListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyHttpError(error: HttpError) {
  if (typeof window === "undefined") return;

  for (const listener of listeners) {
    try {
      listener(error);
    } catch (cause) {
      // 提示失败也不能覆盖原始请求错误。
      console.error("无法显示请求错误提示", cause);
    }
  }
}
