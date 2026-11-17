const TOKEN_KEY = "shareme.access-token";
const sessionInvalidationListeners = new Set<() => void>();

/** 本地联调使用 sessionStorage，仅当前浏览器标签页保存；不供 Server Component 使用。 */
export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  window.sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  if (typeof window !== "undefined")
    window.sessionStorage.removeItem(TOKEN_KEY);
}

export function subscribeSessionInvalidation(listener: () => void) {
  sessionInvalidationListeners.add(listener);
  return () => {
    sessionInvalidationListeners.delete(listener);
  };
}

export function invalidateSession(requestToken: string | null) {
  // 迟到的 401 只能使发出该请求的会话失效。
  if (typeof window === "undefined" || requestToken !== getAccessToken()) return;

  clearAccessToken();
  for (const listener of sessionInvalidationListeners) listener();
}
