import axios from "axios";
import { HTTP_CONFIG } from "@/config/http";
import { getAccessToken, invalidateSession } from "@/lib/auth/token";

/** 仅用于浏览器端；服务端请求需另行显式传入当前用户凭证。 */
export const httpClient = axios.create({
  baseURL: HTTP_CONFIG.baseURL,
  timeout: HTTP_CONFIG.timeout,
  headers: { Accept: "application/json" },
});

httpClient.interceptors.request.use((config) => {
  if (typeof window === "undefined")
    throw new Error("httpRequest 只能在客户端事件或 effect 中调用");
  // 避免意外把 Bearer token 发送到其他域名。
  if (
    !config.url?.startsWith("/") ||
    config.url.startsWith("//") ||
    config.baseURL !== HTTP_CONFIG.baseURL
  ) {
    throw new Error("API 地址必须使用以 / 开头的相对路径");
  }
  const token = getAccessToken();
  if (token && !config.headers.has("Authorization"))
    config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

httpClient.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && error.config) {
    const authorization = error.config.headers.get("Authorization");
    if (typeof authorization === "string" && authorization.startsWith("Bearer ")) {
      invalidateSession(authorization.slice("Bearer ".length));
    } else if (authorization === undefined) {
      invalidateSession(null);
    }
  }
  throw error;
});
