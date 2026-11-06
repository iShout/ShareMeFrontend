/** 浏览器始终走同源代理，Java 地址只在 next.config.ts 中配置。 */
export const HTTP_CONFIG = {
  baseURL: "/api",
  timeout: 15_000,
  transferTimeout: 120_000,
} as const;
