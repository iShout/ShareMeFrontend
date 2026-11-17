import type { NextConfig } from "next";

// 使用专属 /api 前缀，避免 /user 页面和 Java /user 接口互相冲突。
const javaApiOrigin = (
  process.env.JAVA_API_ORIGIN ?? "http://127.0.0.1:8080"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
    agentFeedback: true,
    // 与文件请求超时保持一致，避免 Next.js 默认 30 秒提前断开上传。
    proxyTimeout: 120_000,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/api/:path*", destination: `${javaApiOrigin}/:path*` },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
