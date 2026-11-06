const TOKEN_KEY = "shareme.access-token";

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
