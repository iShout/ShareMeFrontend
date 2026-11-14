# ShareMe Web

Next.js App Router + React + TypeScript + Ant Design + Tailwind CSS + Axios。当前用于本地 Java / MySQL 联调。

## 启动

```bash
npm install
cp .env.example .env.local
npm run dev
```

打开 http://localhost:3000。默认 Java 地址为 `http://127.0.0.1:8080`；修改 `.env.local` 的 `JAVA_API_ORIGIN` 后重启 Next.js。MySQL 由 Java 连接，数据库账号、密码和 JWT secret 只配置在后端。

## 目录与编写位置

```text
src/
├── app/                         # 路由入口：只组装页面、处理路由参数和 metadata
│   ├── layout.tsx               # 全局布局和样式
│   ├── page.tsx                 # / → /post
│   ├── not-found.tsx            # 全局 404（包括 /404）
│   ├── providers.tsx            # 全局 AuthProvider 和唯一的认证弹窗
│   └── (business)/              # 公共业务布局、加载与错误边界
│       ├── layout.tsx
│       ├── loading.tsx
│       ├── error.tsx
│       ├── post/
│       │   ├── page.tsx         # /post
│       │   ├── new/page.tsx     # /post/new
│       │   └── [postId]/
│       │       ├── page.tsx     # /post/:postId
│       │       └── edit/page.tsx
│       └── user/
│           ├── page.tsx         # /user 个人中心
│           └── [userId]/page.tsx
├── features/
│   ├── auth/{components,hooks,context,providers}/
│   ├── post/{pages,components,hooks}/
│   └── user/{pages,components,hooks}/
├── components/
│   ├── layouts/                 # 全站公共布局、导航
│   └── ui/                      # 跨业务通用组件
├── api/{auth,post,user}.ts       # API 定义统一调用请求封装
├── types/{auth,post,user}.ts     # 与 Java DTO 对齐的类型
├── config/http.ts               # /api 前缀、普通请求和文件超时
└── lib/
    ├── auth/token.ts            # 当前标签页 sessionStorage token
    └── http/                    # Axios 实例、请求、文件传输、错误类型
```

`@/` 指向 `src/`。业务代码写在 `features/<业务>/pages`，专属组件放 `components`，专属逻辑放 `hooks`。`app` 保持轻量。需要交互、effect 或浏览器 API 的组件添加 `"use client"`；其余组件默认保留服务端渲染。

登录和注册通过全局 antd Modal 展示，使用 `useAuth().openAuth("login" | "register")` 打开。登录成功保存 token、通过 `/auth/me` 获取用户并关闭弹窗，保留当前页面；注册成功切回登录表单。刷新时恢复身份，退出时清理共享状态和 token。原 `/login` 页面及认证专用布局已删除，该地址现在返回 404。业务页是待开发页面壳，不会发起虚构的 CRUD 请求。Java 目前仅有认证、创建用户、头像与帖子图片接口；用户详情、帖子列表/详情/创建/编辑仍需补后端接口。业务路由尚未添加登录守卫；API 权限始终由 Java Spring Security 验证。

## 品牌图标、Logo 与 Tailwind 配色

网页图标使用 `src/app/icon.svg`，并提供包含 16/32/48px 的 `src/app/favicon.ico`。Next.js 会自动生成图标标签。源素材在 `public/brand/`；更新源图标后，需要同步这两个网页图标文件。

组件中使用共享的 `BrandLogo`，服务端与客户端组件都支持：

```tsx
import { BrandLogo } from "@/components/ui/brand-logo";

// 图标 + 字标；height 控制高度，宽度按原始比例计算。
<BrandLogo height={40} />;
// 只显示 ShareMe 字标或独立图标。
<BrandLogo variant="wordmark" height={32} />;
<BrandLogo variant="icon" height={32} />;
// 深色底使用白色版。
<BrandLogo appearance="white" height={40} />;
```

业务导航栏已使用该组件。也可以直接通过 `next/image` 的 `src="/brand/shareme-logo.svg"` 引用素材，不需要额外 SVG loader。

全站色值定义在 `src/config/antd-theme.ts`，Ant Design 和 `src/app/site.css` 中的 Tailwind 语义类共用这套颜色：

| 名称 | 值 | 常用类名 |
| --- | --- | --- |
| 页面背景 | `#FFFCF8` | `bg-background` |
| 导航背景 | `#F8F6F3` | `bg-navigation` |
| 选中背景 | `#F7E6E1` | `bg-primary-hover` |
| 主色 | `#B7453D` | `bg-primary` / `text-primary` / `border-primary` |
| 选中文字 | `#9F3731` | `text-accent` |
| 正文 | `#24282B` | `text-foreground` |
| 辅助文字 | `#6E665F` | `text-muted` |
| 控件表面 | `#FFFFFF` | `bg-surface` |

```tsx
<button className="border border-primary bg-primary text-white transition-colors hover:bg-primary-hover hover:text-primary">
  发布分享
</button>
<input className="bg-surface text-foreground placeholder:text-muted" placeholder="写下你的想法" />
```

浅色 hover 背景搭配主色文字；`hover:bg-primary-hover` 是需要时显式添加的状态类，不会自动改变所有主色元素。以上变量也可用于 `ring-primary`、`fill-primary` 等颜色工具类。详见 [Tailwind 主题变量](https://tailwindcss.com/docs/theme) 与 [品牌素材说明](public/brand/README.md)。

## 使用 Ant Design

已安装 `antd`、`@ant-design/icons`、`@ant-design/nextjs-registry`、`@ant-design/cssinjs` 和 `dayjs`。根布局通过 `AntdRegistry` 注入 SSR 首屏样式；外层 `Suspense` 用于兼容已启用的 Next.js Cache Components 对 cssinjs 随机缓存 ID 的预渲染要求；`AntdProvider` 提供简体中文、日期中文和 `App` 上下文。全局主题在 `src/config/antd-theme.ts` 修改，认证弹窗局部主题在 `src/config/auth-theme.ts` 修改；弹窗使用 ShareMe Figma 的珊瑚红与浅灰配色。认证弹窗使用 antd `Modal`、`Alert` 和底部登录/注册切换入口；登录和注册使用 `Form.useForm`、`Form.Item.rules`、`onFinish`、`Input.Password` 和 `Button.loading`。确认密码通过 `dependencies` 联动校验，Java 字段错误通过 `form.setFields` 展示。切换模式或关闭弹窗会清空表单；提交期间禁止关闭和切换。

在客户端组件中直接按需导入：

```tsx
"use client";

import { App, Button } from "antd";
import { CheckOutlined } from "@ant-design/icons";

export function SaveButton() {
  const { message } = App.useApp();

  return (
    <Button
      type="primary"
      icon={<CheckOutlined />}
      onClick={() => message.success("Ant Design 已就绪")}
    >
      显示提示
    </Button>
  );
}
```

弹窗和通知也通过 `App.useApp()` 获取 `modal`、`notification`，以继承全局主题和中文配置。使用事件、hooks 或 `Input.Password` 等复合组件时，将组件放在 `"use client"` 文件中。

Tailwind v4 与 antd 使用 `theme → base → antd → components → utilities` 样式层级；现有全局样式放在 `base`，可用 Tailwind 工具类覆盖 antd。无需额外导入 `antd/dist/reset.css`。

参考：[Ant Design 的 Next.js 集成](https://ant.design/docs/react/use-with-next/)、[Tailwind 样式兼容](https://ant.design/docs/react/compatible-style/)。

## 定义 API

```ts
import { httpRequest } from "@/lib/http";

// GET：第二参数自动作为 query，结果直接是后端响应体。
export const getItems = (params: { page: number }) =>
  httpRequest<Item[]>("/your-endpoint", params);

// POST / PUT / PATCH / DELETE：第二参数作为 body。
export const createItem = (data: CreateItemRequest) =>
  httpRequest<Item>("/your-endpoint", data, { method: "POST" });

// 同时传 body 和 query；可继续传 headers、signal、timeout 等 Axios 配置。
httpRequest("/your-endpoint", data, {
  method: "PUT",
  params: { draft: true },
  signal: controller.signal,
});
```

上述 Item 类型和 `/your-endpoint` 是定义新业务 API 的示意，需自行实现。已有可直接调用的接口见 `src/api/`。

**调用范围：** 当前请求层用于客户端组件的事件或 effect。不要在组件渲染期间调用，也不要在 Server Component 中调用；服务端渲染如需接口数据，应另建服务端请求层并逐请求传入用户凭证。不会在 Node 全局实例保存用户 token。

请求自动携带当前 `sessionStorage` token。只接受 `/` 开头的同源相对接口路径，调用时不加 `/api`。结果直接返回 Java 的 JSON，没有额外的 `code/data` 解包约定。`204` 等空响应可声明 `httpRequest<void>`。GET/HEAD 使用第二参数传 query；DELETE 若要传 query，放在第三参数 `params` 中。

## 文件上传与下载

```ts
import { httpUpload, httpDownload } from "@/lib/http";
import { uploadAvatar } from "@/api/user";
import { uploadPostImage, syncPostImages } from "@/api/post";

await uploadAvatar(file, {
  onUploadProgress: ({ progress }) => console.log(progress),
  signal: controller.signal,
});
await uploadPostImage(postId, file, 1);
await syncPostImages(postId, {
  images: [
    { imageId: existingImageId, sortOrder: 1 },
    { newFileIndex: 0, sortOrder: 2 },
  ],
}, [newFile]);

// 通用上传：FormData 直接交给浏览器，不手动指定 Content-Type / boundary。
const form = new FormData();
form.append("file", file);
await httpUpload<UploadResult>("/your-upload-endpoint", form);

// 下载返回 Blob；也适用于带鉴权的图片预览。
const blob = await httpDownload("/user/1/avatar");
const url = URL.createObjectURL(blob);
// 将 url 用作 img.src 或 a.href；预览卸载/下载完成后释放：
URL.revokeObjectURL(url);
```

帖子图片同步使用 JSON Blob `request` 和重复的 `newFiles` part，与 Java `@RequestPart` 匹配。同步中的 `newFileIndex` 从 0 开始，`sortOrder` 为 1–9。

普通请求默认 15 秒，文件默认 120 秒；可按调用覆盖。Next.js 转发超时也设为 120 秒，避免默认 30 秒提前中断文件传输。**后端当前限制单文件 2MB、整次 multipart 请求 20MB**，前端延长超时不会改变此限制。头像和帖子图片读取同样需要认证，直接 `<img src="/api/...">` 不会自动附带 sessionStorage 中的 token，应使用下载 API 获取 Blob。后端返回的相对 `imageUrl`（如 `/posts/...`）也应通过请求层读取，不要当作前端页面路径。

## 错误处理

```ts
import axios from "axios";
import { HttpError } from "@/lib/http";

try {
  await someApi();
} catch (error) {
  if (axios.isCancel(error)) return;
  if (error instanceof HttpError) {
    console.log(error.message, error.status, error.fieldErrors, error.code);
    // 401：页面决定是否清除 token 并跳转登录；403：提示无权限。
  }
}
```

JSON 和 Blob 错误统一转换为 `HttpError`，保留 Java `statusCode/message/fieldErrors` 对应信息以及原始 cause。请求失败默认通过全局 antd Message 显示错误，使用 `App.useApp()` 继承主题和中文配置；同时出现的相同错误共用一条提示，最多显示 3 条。错误仍然抛出，页面可以继续处理字段校验、登录状态或重试；不会自动跳转。登录、注册表单保留字段校验，不再重复展示请求错误 Alert。

取消请求不显示错误提示。头像不存在的 404 使用默认头像，不显示提示；其他头像错误仍正常提示。网络故障、超时使用统一的默认文案。

需要自行展示错误的请求可以关闭默认提示，或只忽略预期状态：

```ts
await httpRequest("/your-endpoint", undefined, { showErrorMessage: false });

await httpRequest("/your-endpoint", undefined, {
  showErrorMessage: (error) => error.status !== 404,
});
```

`httpUpload`、`httpDownload` 同样支持 `showErrorMessage`。

## 代理

```text
浏览器 /api/auth/login          → Java http://127.0.0.1:8080/auth/login
浏览器 /api/user/uploadAvatar   → Java http://127.0.0.1:8080/user/uploadAvatar
浏览器 /api/posts/1/images      → Java http://127.0.0.1:8080/posts/1/images
```

`next.config.ts` 使用 `beforeFiles` rewrites，统一移除 `/api` 前缀，保留 query、HTTP 方法、Authorization 和 multipart 内容。页面 `/user` 和接口 `/api/user/...` 不冲突，也不需要为了本地联调在 Java 开放 CORS。没有配置远程数据库或远程 Java 服务。

`JAVA_API_ORIGIN` 仅服务端读取，不需要 `NEXT_PUBLIC_`。如果更改后端端口或 context path，在此修改地址即可。`next build` / `next start` 也使用 rewrites，发布前需在构建环境设置真实目标地址；静态导出不支持这套代理。

## 检查

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

请求层测试使用 mock adapter，不需要 Java 或数据库在线；本地完整联调需自行启动 MySQL 和 Java。

参考：[Next.js rewrites](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites)、[Axios 官方文档和示例](https://github.com/axios/axios)。
