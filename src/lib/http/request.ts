import axios, { type AxiosRequestConfig } from "axios";
import { HTTP_CONFIG } from "@/config/http";
import { httpClient } from "./client";
import { normalizeHttpError, type HttpError } from "./error";
import { notifyHttpError } from "./feedback";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD";
export type RequestOptions = Omit<
  AxiosRequestConfig,
  "url" | "baseURL" | "method" | "data" | "params"
> & {
  method?: HttpMethod;
  /** POST/PUT 等方法需要额外 query 参数时使用。 */
  params?: Record<string, unknown>;
  /** 默认显示全局错误提示；可关闭，或按错误状态决定是否显示。 */
  showErrorMessage?: boolean | ((error: HttpError) => boolean);
};

/** 默认 GET：第二参为 query；POST/PUT/PATCH/DELETE：第二参为 body。直接返回响应体。 */
export async function httpRequest<T = unknown>(
  url: string,
  payload?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", params, showErrorMessage = true, ...config } = options;
  try {
    const response = await httpClient.request<T>({
      ...config,
      url,
      method,
      params: method === "GET" || method === "HEAD" ? payload : params,
      data: method === "GET" || method === "HEAD" ? undefined : payload,
    });
    return response.data;
  } catch (error) {
    // 保留 Axios 取消语义，调用端可以使用 axios.isCancel(error)。
    if (axios.isCancel(error)) throw error;
    const httpError = await normalizeHttpError(error);
    const shouldShow =
      typeof showErrorMessage === "function"
        ? showErrorMessage(httpError)
        : showErrorMessage;
    if (shouldShow && !config.signal?.aborted) notifyHttpError(httpError);
    throw httpError;
  }
}

/** 不手动设置 Content-Type，让浏览器生成 multipart boundary。支持上传进度和 AbortSignal。 */
export function httpUpload<T = unknown>(
  url: string,
  data: FormData,
  options: RequestOptions = {},
): Promise<T> {
  return httpRequest<T>(url, data, {
    timeout: HTTP_CONFIG.transferTimeout,
    ...options,
    method: options.method ?? "POST",
  });
}

/** 返回 Blob，由页面决定预览、下载文件名和 URL.revokeObjectURL 的时机。 */
export function httpDownload(
  url: string,
  params?: Record<string, unknown>,
  options: Omit<RequestOptions, "method" | "responseType"> = {},
): Promise<Blob> {
  return httpRequest<Blob>(url, params, {
    timeout: HTTP_CONFIG.transferTimeout,
    ...options,
    method: "GET",
    responseType: "blob",
  });
}
