# Authentication modal design QA

final result: passed

## Scope and source truth

- Implemented component: global login/register modal in `src/features/auth/components/`.
- Layout truth: user-provided Xiaohongshu screenshot, right-hand pane only. No QR column, SMS controls, agreement checkbox or tab strip. Requested copy: 用户登录 and 注册账号.
- Palette truth: Figma file `Njkxhl5U8jLgDejChj8A9V`, node `8:1260`. Read high-fidelity design context and screenshot. Primary #DA4F49, ink #24282B, muted #767A7D, soft #F7F8F8, white surface.
- Figma was read only. The original page and its full-screen auth layout were not implemented; the task explicitly combines the screenshot's single-column layout with the Figma palette.
- The Figma-connected NavigationButton component has no implementation in this repository; the existing Ant Design Button is reused.

## Evidence

Evidence directory: `/Users/wayne/.codex/visualizations/2026/11/03/01a19faa-89b0-7102-bac2-1aff2e9b7160/auth-redesign/`.

- Source palette render: `figma-auth.png` (460 × 520).
- Source right-pane normalized crop: `reference-right-pane.png` (400 × 480), cropped from the provided 1688 × 1040 screenshot and scaled from approximately 2× pixels to CSS scale.
- Initial implementation: `login-before.png`.
- Before/after joint comparisons: `comparison-before.png`, `comparison-final.png`.
- Final browser captures: `login-final.png`, `register-final.png`, `register-mobile.png`.
- User-facing paired preview: `auth-preview.png`.

Desktop: in-app browser at 1280 × 720 CSS px, devicePixelRatio 2; screenshot API returned normalized 1280 × 720 images. Login modal bounds: x=440, y=120, width=400, height=480 CSS px. Comparison uses its 400 × 480 crop. Reference and implementation were viewed together in the comparison board; the palette reference was scaled proportionally to 400 × 452.

Mobile: 390 × 640 CSS px. Register modal bounds x=16, y=45.5, width=358, height=549; scrollWidth=clientWidth=358, scrollHeight=clientHeight=549. No modal overflow. Temporary viewport override reset afterward.

## Comparison history

1. Initial visual comparison found [P2] the register link was too high, leaving excess blank space below; the login button also sat above the source's intended vertical rhythm. Evidence: `comparison-before.png`.
2. Fix: container/body use flex layout, footer uses remaining vertical space, login submit margin increased. The modal remains 400 × 480. Evidence: `comparison-final.png`; no actionable P0/P1/P2 visual differences remain within the requested adaptations.

## Required fidelity surfaces

- Typography: centered bold 22px title, 15px fields, 16px submit, 14px secondary action. Noto Sans SC is preferred with PingFang SC / Microsoft YaHei fallbacks. No remote font dependency added. Chinese system fallback is acceptable for this palette-and-layout adaptation.
- Spacing/layout: screenshot-derived 400px single column, 48px desktop side padding, 48px pill inputs/buttons, 20px surface radius; 28px side padding on mobile. Register retains the existing five backend-required fields and naturally grows taller. Labels remain accessible while visually hidden.
- Colors/tokens: scoped ConfigProvider uses the exact Figma palette. Computed browser button background rgb(218,79,73), foreground rgb(36,40,43), surface white. Existing unrelated business navigation theme remains unchanged.
- Images/assets: no image assets belong to the requested form-only region. QR/brand images in the excluded left pane are intentionally absent. Password visibility and close icons reuse Ant Design's supplied icons; no drawn replacement assets.
- Copy: 用户登录, account/password placeholders, bottom 注册账号, registration title 注册账号, reverse action 已有账号？返回登录. No SMS or privacy-policy consent text.

## Interaction verification

Using an independent local production preview and in-memory mock auth endpoints (no database writes):

- Login opens, account/password fields render, requested registration action switches forms without URL navigation.
- Confirm-password mismatch appears in the current registration UI.
- Successful registration switches to login with a success alert.
- Login submission disables inputs, close control and registration action.
- Successful login closes modal and updates navigation while preserving /post.
- Logout restores unauthenticated navigation.
- Browser warnings/errors: none.
- Desktop and mobile primary controls remain visible and usable.

## Technical validation and limits

- ESLint, TypeScript, Ant Design lint and 8 existing HTTP tests passed.
- Final production build passed without CSS parser warnings.
- New CSS is prefixed `shareme-auth-*` because the existing Tailwind Turbopack CSS loader does not preserve CSS-module global-selector handling.
- Authentication APIs/provider behavior are reused. Real Java/database registration was not exercised in this UI task; existing backend behavior is outside this visual scope.

## Implementation checklist

- [x] Single-column account/password login; remove segmented switch.
- [x] Apply Figma palette to authentication only.
- [x] Bottom registration action and reverse login action.
- [x] Preserve validation, async submit states, accessible labels and modal focus behavior.
- [x] Desktop/mobile visual comparison and interaction checks.

## Follow-up polish

None required for this task.
