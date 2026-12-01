import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import axios, {
  AxiosError,
  AxiosHeaders,
  type InternalAxiosRequestConfig,
} from "axios";
import { httpClient } from "../src/lib/http/client";
import {
  httpRequest,
  httpUpload,
  httpDownload,
  HttpError,
} from "../src/lib/http";
import {
  setAccessToken,
  getAccessToken,
  clearAccessToken,
  subscribeSessionInvalidation,
} from "../src/lib/auth/token";
import { login } from "../src/api/auth";
import { uploadAvatar } from "../src/api/user";
import { syncPostImages, uploadPostImage } from "../src/api/post";
import { getAvatarImageUrl, loadAvatarBlob } from "../src/features/auth/lib/avatar";
import { fetchConversationHistory, streamAgent } from "../src/features/ai-chat/lib/stream-agent";
import { subscribeHttpErrors } from "../src/lib/http/feedback";

const originalAdapter = httpClient.defaults.adapter;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      sessionStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
      },
    },
  });
});
afterEach(() => {
  httpClient.defaults.adapter = originalAdapter;
});
after(() => {
  if (originalWindow)
    Object.defineProperty(globalThis, "window", originalWindow);
  else Reflect.deleteProperty(globalThis, "window");
});

function mockResponse(
  inspect: (config: InternalAxiosRequestConfig) => void,
  data: unknown = { ok: true },
) {
  httpClient.defaults.adapter = async (config) => {
    inspect(config);
    return {
      config,
      data,
      status: 200,
      statusText: "OK",
      headers: new AxiosHeaders(),
    };
  };
}

test("post avatars use the same-origin API and preserve local preview URLs", () => {
  assert.equal(getAvatarImageUrl("/user/123/avatar"), "/api/user/123/avatar");
  assert.equal(getAvatarImageUrl("/api/user/123/avatar"), "/api/user/123/avatar");
  assert.equal(
    getAvatarImageUrl("blob:http://localhost/preview"),
    "blob:http://localhost/preview",
  );
  assert.equal(getAvatarImageUrl(null), "/brand/default-avatar.jpg");
});

test("GET uses query, unwraps body, and attaches the current token", async (t) => {
  const notifications: HttpError[] = [];
  t.after(subscribeHttpErrors((error) => notifications.push(error)));
  setAccessToken("test-token");
  mockResponse((config) => {
    assert.equal(config.baseURL, "/api");
    assert.equal(config.method, "get");
    assert.deepEqual(config.params, { page: 2, keyword: "中文" });
    assert.equal(config.data, undefined);
    assert.equal(config.headers.get("Authorization"), "Bearer test-token");
  });
  assert.deepEqual(await httpRequest("/posts", { page: 2, keyword: "中文" }), {
    ok: true,
  });
  clearAccessToken();
  assert.equal(getAccessToken(), null);
  assert.equal(notifications.length, 0);
});

test("POST sends JSON body and independent query with cancellation signal", async () => {
  const controller = new AbortController();
  mockResponse((config) => {
    assert.equal(config.method, "post");
    assert.deepEqual(JSON.parse(config.data), { title: "test" });
    assert.deepEqual(config.params, { draft: true });
    assert.equal(config.signal, controller.signal);
  });
  await httpRequest(
    "/posts",
    { title: "test" },
    { method: "POST", params: { draft: true }, signal: controller.signal },
  );
});

test("uploads preserve FormData, timeout, progress and exact Java fields", async () => {
  const file = new File(["image-bytes"], "photo.png", { type: "image/png" });
  const onUploadProgress = () => {};
  mockResponse((config) => {
    assert.ok(config.data instanceof FormData);
    const file = config.data.get("file");
    assert.ok(file instanceof File);
    assert.equal(file.name, "photo.png");
    assert.equal(config.timeout, 120_000);
    assert.equal(config.onUploadProgress, onUploadProgress);
    assert.equal(config.url, "/user/uploadAvatar");
  });
  await uploadAvatar(file, { onUploadProgress });
  mockResponse((config) => {
    assert.equal(config.data.get("sortOrder"), "3");
    assert.equal(config.url, "/posts/1/images");
  });
  await uploadPostImage(1, file, 3);
});

test("image synchronization uses PUT and a JSON part plus repeated newFiles", async () => {
  const request = { images: [{ newFileIndex: 0, sortOrder: 1 }] };
  let jsonPart: Blob | undefined;
  mockResponse((config) => {
    assert.equal(config.method, "put");
    jsonPart = config.data.get("request");
    assert.equal(jsonPart?.type, "application/json");
    assert.equal(config.data.getAll("newFiles").length, 2);
  }, []);
  await syncPostImages(4, request, [
    new File(["a"], "a.png"),
    new File(["b"], "b.png"),
  ]);
  assert.deepEqual(JSON.parse(await jsonPart!.text()), request);
});

test("download returns binary without JSON unwrapping", async () => {
  const blob = new Blob(["binary"], { type: "image/png" });
  mockResponse((config) => {
    assert.equal(config.responseType, "blob");
    assert.equal(config.timeout, 120_000);
  }, blob);
  assert.equal(await httpDownload("/user/1/avatar"), blob);
});

test("avatar loading preserves custom images and handles empty responses", async () => {
  const controller = new AbortController();
  const blob = new Blob(["avatar"], { type: "image/jpeg" });
  mockResponse((config) => {
    assert.equal(config.url, "/user/1/avatar");
    assert.equal(config.signal, controller.signal);
  }, blob);
  assert.equal(await loadAvatarBlob(1, controller.signal), blob);

  mockResponse(() => {}, new Blob());
  assert.equal(await loadAvatarBlob(1), null);
});

test("missing avatars fall back without hiding authentication or server errors", async (t) => {
  const notifications: HttpError[] = [];
  t.after(subscribeHttpErrors((error) => notifications.push(error)));
  for (const status of [404, 401, 500]) {
    httpClient.defaults.adapter = async (config) => {
      throw new AxiosError("avatar request failed", "ERR_BAD_RESPONSE", config,
        undefined, {
          config,
          status,
          statusText: "Error",
          headers: new AxiosHeaders(),
          data: new Blob([JSON.stringify({ message: "头像请求失败" })], {
            type: "application/json",
          }),
        });
    };
    if (status === 404) {
      assert.equal(await loadAvatarBlob(1), null);
      assert.equal(notifications.length, 0);
    } else {
      await assert.rejects(loadAvatarBlob(1), (error: unknown) => {
        assert.ok(error instanceof HttpError);
        assert.equal(error.status, status);
        return true;
      });
    }
  }
  assert.deepEqual(notifications.map((error) => error.status), [401, 500]);
});

test("cancelled avatar loading stays cancelled", async (t) => {
  const notifications: HttpError[] = [];
  t.after(subscribeHttpErrors((error) => notifications.push(error)));
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(loadAvatarBlob(1, controller.signal), axios.isCancel);
  assert.equal(notifications.length, 0);
});

test("normalizes and notifies Java and Blob errors once, then rejects with the same error", async (t) => {
  const notifications: HttpError[] = [];
  t.after(subscribeHttpErrors((error) => notifications.push(error)));
  for (const blob of [false, true]) {
    httpClient.defaults.adapter = async (config) => {
      const body = {
        statusCode: 400,
        message: "参数错误",
        fieldErrors: { username: "不能为空" },
      };
      throw new AxiosError(
        "bad request",
        "ERR_BAD_REQUEST",
        config,
        undefined,
        {
          config,
          status: 400,
          statusText: "Bad Request",
          headers: new AxiosHeaders(),
          data: blob
            ? new Blob([JSON.stringify(body)], { type: "application/json" })
            : body,
        },
      );
    };
    await assert.rejects(httpRequest("/test"), (error: unknown) => {
      assert.ok(error instanceof HttpError);
      assert.equal(error.status, 400);
      assert.equal(error.message, "参数错误");
      assert.deepEqual(error.fieldErrors, { username: "不能为空" });
      assert.equal(notifications.at(-1), error);
      return true;
    });
  }
  assert.equal(notifications.length, 2);
});

test("handles network failure and preserves Axios cancellation", async () => {
  httpClient.defaults.adapter = async (config) => {
    throw new AxiosError("Network Error", "ERR_NETWORK", config);
  };
  await assert.rejects(httpRequest("/test"), /无法连接服务/);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    httpRequest("/test", undefined, { signal: controller.signal }),
    (error: unknown) => axios.isCancel(error),
  );
});

test("expired requests clear the current session even when global messages are disabled", async (t) => {
  const invalidations: (string | null)[] = [];
  t.after(subscribeSessionInvalidation(() => invalidations.push(getAccessToken())));
  setAccessToken("expired-token");

  httpClient.defaults.adapter = async (config) => {
    assert.equal(config.headers.get("Authorization"), "Bearer expired-token");
    throw new AxiosError("unauthorized", "ERR_BAD_REQUEST", config, undefined, {
      config,
      status: 401,
      statusText: "Unauthorized",
      headers: new AxiosHeaders(),
      data: {},
    });
  };

  await assert.rejects(httpRequest("/user/meDetail", undefined, { showErrorMessage: false }), HttpError);
  assert.equal(getAccessToken(), null);
  assert.deepEqual(invalidations, [null]);
});

test("login failures, forbidden responses, and stale 401s preserve the active token", async (t) => {
  const invalidations: string[] = [];
  t.after(subscribeSessionInvalidation(() => invalidations.push("invalidated")));
  setAccessToken("old-token");

  httpClient.defaults.adapter = async (config) => {
    const status = config.url === "/forbidden" ? 403 : 401;
    if (config.url === "/auth/login") {
      assert.equal(config.headers.get("Authorization"), false);
    }
    if (config.url === "/stale") {
      assert.equal(config.headers.get("Authorization"), "Bearer old-token");
      setAccessToken("new-token");
    }
    throw new AxiosError("request failed", "ERR_BAD_REQUEST", config, undefined, {
      config,
      status,
      statusText: "Request Failed",
      headers: new AxiosHeaders(),
      data: {},
    });
  };

  await assert.rejects(login({ username: "tester", password: "invalid" }), HttpError);
  await assert.rejects(httpRequest("/forbidden"), HttpError);
  assert.equal(getAccessToken(), "old-token");

  await assert.rejects(httpRequest("/stale"), HttpError);
  assert.equal(getAccessToken(), "new-token");
  assert.deepEqual(invalidations, []);
});

test("AI history and streaming report expired credentials to the same session listener", async (t) => {
  const invalidations: (string | null)[] = [];
  t.after(subscribeSessionInvalidation(() => invalidations.push(getAccessToken())));
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 401 }));
  const { signal } = new AbortController();

  setAccessToken("history-token");
  await assert.rejects(fetchConversationHistory("conversation", signal), /401/);
  assert.equal(getAccessToken(), null);

  setAccessToken("stream-token");
  await assert.rejects(streamAgent("conversation", "你好", () => {}, signal), /401/);
  assert.equal(getAccessToken(), null);
  assert.deepEqual(invalidations, [null, null]);
});

test("AI streaming returns sources from done events and accepts older events without sources", async (t) => {
  setAccessToken("stream-token");
  const sources = [{
    postId: "9007199254740993",
    title: "杭州散步路线",
    excerpt: "沿河步道适合散步。",
  }];
  let events = "";
  t.mock.method(globalThis, "fetch", async () => {
    const bytes = new TextEncoder().encode(events);
    return new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(bytes.slice(0, 13));
        controller.enqueue(bytes.slice(13, 37));
        controller.enqueue(bytes.slice(37));
        controller.close();
      },
    }));
  });

  for (const done of [{ type: "done", sources }, { type: "done" }]) {
    events = JSON.stringify({ type: "delta", text: "路线建议" }) + "\n"
      + JSON.stringify(done) + "\n";
    let text = "";
    const result = await streamAgent(
      "conversation", "杭州散步", (delta) => { text += delta; },
      new AbortController().signal,
    );
    assert.equal(text, "路线建议");
    assert.deepEqual(result, "sources" in done ? sources : []);
  }
});

test("reports network errors and timeouts with readable messages", async (t) => {
  const notifications: HttpError[] = [];
  t.after(subscribeHttpErrors((error) => notifications.push(error)));

  for (const code of ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"]) {
    httpClient.defaults.adapter = async (config) => {
      throw new AxiosError("request failed", code, config);
    };
    await assert.rejects(httpRequest("/test"), HttpError);
  }

  assert.deepEqual(notifications.map((error) => error.message), [
    "无法连接服务，请确认本地 Java 服务已启动",
    "请求超时，请稍后重试",
    "请求超时，请稍后重试",
  ]);
});

test("silent requests and filtered statuses still reject without notifying", async (t) => {
  const notifications: HttpError[] = [];
  t.after(subscribeHttpErrors((error) => notifications.push(error)));

  httpClient.defaults.adapter = async (config) => {
    assert.equal("showErrorMessage" in config, false);
    throw new AxiosError("not found", "ERR_BAD_REQUEST", config, undefined, {
      config,
      status: 404,
      statusText: "Not Found",
      headers: new AxiosHeaders(),
      data: { message: "资源不存在" },
    });
  };

  await assert.rejects(
    httpRequest("/test", undefined, { showErrorMessage: false }),
    HttpError,
  );
  await assert.rejects(
    httpDownload("/test", undefined, {
      showErrorMessage: (error) => error.status !== 404,
    }),
    HttpError,
  );
  assert.equal(notifications.length, 0);

  await assert.rejects(
    httpUpload("/test", new FormData(), {
      showErrorMessage: (error) => error.status === 404,
    }),
    HttpError,
  );
  assert.equal(notifications.length, 1);
});

test("unsubscribing prevents stale feedback handlers from being called", async () => {
  const notifications: HttpError[] = [];
  const unsubscribe = subscribeHttpErrors((error) => notifications.push(error));
  unsubscribe();
  httpClient.defaults.adapter = async (config) => {
    throw new AxiosError("Network Error", "ERR_NETWORK", config);
  };
  await assert.rejects(httpRequest("/test"), HttpError);
  assert.equal(notifications.length, 0);
});

test("rejects external URLs before attaching credentials", async () => {
  mockResponse(() => assert.fail("must not reach adapter"));
  await assert.rejects(httpRequest("https://example.com"), /相对路径/);
  await assert.rejects(httpUpload("//example.com", new FormData()), /相对路径/);
});
