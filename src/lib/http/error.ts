import axios from "axios";

export interface ApiErrorBody {
  statusCode?: number;
  message?: string;
  fieldErrors?: Record<string, string> | null;
}

export class HttpError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly fieldErrors?: Record<string, string> | null,
    public readonly code?: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "HttpError";
  }
}

export async function normalizeHttpError(error: unknown): Promise<HttpError> {
  if (!axios.isAxiosError<ApiErrorBody>(error)) {
    return new HttpError(
      error instanceof Error ? error.message : "请求失败",
      undefined,
      undefined,
      undefined,
      { cause: error },
    );
  }
  let body = error.response?.data;
  // 文件下载失败时，Axios 也会把后端 JSON 错误读取成 Blob。
  if (typeof Blob !== "undefined" && body instanceof Blob) {
    try {
      body = JSON.parse(await body.text()) as ApiErrorBody;
    } catch {
      body = undefined;
    }
  }
  const message =
    typeof body?.message === "string"
      ? body.message
      : error.code === "ECONNABORTED" || error.code === "ETIMEDOUT"
        ? "请求超时，请稍后重试"
        : !error.response
          ? "无法连接服务，请确认本地 Java 服务已启动"
          : `请求失败（${error.response.status}）`;
  return new HttpError(
    message,
    error.response?.status,
    body?.fieldErrors,
    error.code,
    { cause: error },
  );
}
