# ShareMe 品牌素材

卡通简约风：珊瑚红笑脸气泡作为主角，原有蓝色作为后层气泡的副色，表达温暖的分享与交流。ShareMe 使用原创圆润几何字标：Share 为正文色，Me 为珊瑚红。

## 选择素材

| 文件 | 用途 |
| --- | --- |
| `shareme-icon.svg` | 透明背景、珊瑚红 + 蓝色独立图标 |
| `shareme-wordmark.svg` | 透明背景、独立 ShareMe 字标 |
| `shareme-logo.svg` | 图标 + 字标横向组合，适合导航栏、登录页 |
| `shareme-app-icon.svg` | 带浅珊瑚红圆角底的应用图标 |
| `shareme-icon-white.svg` | 深色背景用的白色独立图标 |
| `shareme-wordmark-white.svg` | 深色背景用的白色字标 |
| `shareme-logo-white.svg` | 深色背景用的白色组合 Logo |
| `shareme-logo-on-dark.svg` | 深色背景用的彩色组合 Logo，Share 字标改为近白色 |
| `shareme-icon-mono.svg` | 单色独立图标 |
| `shareme-logo-mono.svg` | 单色组合 Logo |
| `shareme-brand-preview.svg` | 整套素材的展示板，包含说明文字，不作为生产 Logo |

生产 SVG 均为纯矢量路径，无嵌入位图、外部链接、字体或脚本依赖。字标是 ShareMe 七个字母的专用绘图，不是可安装的字体文件。除应用图标外，生产素材均为透明背景，笑脸也镂空，能自然适配底色。

## 项目中使用

文件位于 Next.js 的 `public/brand/`，可直接引用：

本项目已经封装 `src/components/ui/brand-logo.tsx`：

```tsx
import { BrandLogo } from "@/components/ui/brand-logo";

<BrandLogo height={40} />
<BrandLogo variant="wordmark" height={32} />
<BrandLogo variant="icon" height={32} />
<BrandLogo appearance="white" height={40} />
```

网页 favicon 使用 `src/app/icon.svg` 与 `src/app/favicon.ico`。在其他项目中，也可以用原生图片标签：

```html
<img src="/brand/shareme-logo.svg" alt="ShareMe" width="173" height="40" />
<img src="/brand/shareme-icon.svg" alt="ShareMe" width="32" height="32" />
<img src="/brand/shareme-wordmark.svg" alt="ShareMe" width="160" height="40" />
```

- 保持原始宽高比，CSS 可使用 `height: 40px; width: auto;`。
- 建议独立图标至少 24px，组合 Logo 至少 32px 高。16px 时优先使用单色图标。
- 四周保留至少图标高度 1/8 的留白，避免挤压、拉伸或加重阴影。
- 单色版使用 `currentColor`，内联 SVG 时可随 CSS `color` 改色。通过 `<img>` 引用时不会继承页面文字颜色，默认黑色；深色背景直接选白色版。
- 彩色版可在 SVG 中替换以下颜色值。

## 品牌色

| 颜色 | HEX | 用途 |
| --- | --- | --- |
| 珊瑚红 | `#DA4F49` | 主气泡、Me 字标，品牌主色 |
| 分享蓝 | `#1D4ED8` | 后层气泡，保留原有蓝色作为副色 |
| 正文色 | `#24282B` | Share 字标、深色展示背景 |
| 辅助文字 | `#767A7D` | 展示板与说明文字 |
| 浅灰输入背景 | `#F7F8F8` | 展示板底色、深色背景上 Share 字标的近白色 |
| 浅珊瑚红 | `#FCEDEB` | 由主色衍生的应用图标底色 |

素材可以复制到其他项目使用，保留 `viewBox` 即可等比缩放。无需安装字体或额外依赖。
