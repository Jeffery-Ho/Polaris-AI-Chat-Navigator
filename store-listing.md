# 商店文案

Chrome、Edge、Firefox 使用以下英文文案。短描述同步自 `manifest.build.json`；两项功能名称统一为 **Table of Contents** 与 **Outline**。

## 编写约束

- 用自然句子说明用户能做什么，保留必要的功能名称。旧的 Chapter View 对应 Outline；目录功能使用 Table of Contents。
- Chrome 描述不罗列全部支持平台、不添加关键词段落。确需说明兼容性时，只提及与上下文直接相关的少量品牌，最多 5 个；完整列表通过官网提供。
- 同一关键词自然使用，通常少于 5 次；不要为搜索排名重复词语、品牌或同义名称。
- 2026-11-06 的拒审通知将 11 个平台名称的连续名单判为 Keyword Spam（Yellow Argon）。本版删除整段名单，以功能说明代替。
- 本轮后台修改仅保存草稿，不提交审核、不发布、不上传新扩展包；后续提交须遵循用户当次的明确指令。
- Chrome Web Store 与 Edge Add-ons 每次上传新包（包括草稿替换、被拒重传、待审核与已发布状态）都要求包内 `manifest.json` 的数字 `version` 严格大于此前已上传过的最高版本；仅改 `version_name` 中的 `build`（例如继续使用 `1.10.0(486)`）会被拒绝，重传前必须至少升级一位 patch 版本号（如 `1.10.0` → `1.10.1`）并同步递增 `build`。
- 保存后重新打开编辑页确认内容；后台已保存、已提交审核与公开生效分别报告。

规则来源：[Chrome Web Store Spam policy FAQ — Keyword spam](https://developer.chrome.com/docs/webstore/program-policies/spam-faq#keyword-spam)。

## Short description

```text
Navigate long ChatGPT, Claude & Gemini chats with less lag using a Table of Contents, Outline, search, and clean exports.
```

## Detailed description

```text
Polaris helps reduce browser lag and endless scrolling in long AI conversations on ChatGPT, Claude, Gemini, and other supported websites by organizing every thread into a structured side panel. A compact in-page launcher shows live turn and chapter metrics so you can open the panel right where you work.

Table of Contents groups each thread by your questions, showing headings, lists, and tables in one clear index. Click any entry to jump straight back to the exact message on the page.

Outline gives you an expandable reading tree without losing your place. Focus on an answer, keep paragraph anchors aligned as the window resizes, and copy a single chapter or full response in one click.

Search with precision: Filter results by your questions, AI replies, or pinned chapters, and step through individual matches one by one instead of guessing where a keyword appeared.

Pin what matters: Press P or click the star on key replies and chapters to build a shortlist inside any session, then return to critical decisions anytime.

Built for massive threads: Long conversation mode keeps earlier messages accessible even when the webpage unloads older history, while off-screen rendering optimization eases page lag. When a thread grows too big, copy a Context Handoff prompt to continue cleanly in a fresh session, or save to Markdown, HTML, and print-ready PDF.

Flexible Free & Pro plans: Start free on your first two platforms with daily Long mode, export, and Handoff/PDF trials plus 3 pins per session. Polaris Pro is a one-time purchase for up to 3 devices—no subscription—unlocking every supported site, unlimited Long mode, unlimited pins, and pinned-only exports.

Light and dark themes match your browser naturally. Your conversation content stays locally in your browser and is never uploaded to external servers. Supported sites and details: https://polaris-ai.work/
```

## 中文商店描述（Chrome / Edge / Firefox 本地化栏位）

### 简短描述

```text
为 ChatGPT、Claude、Gemini 长对话生成目录与大纲，支持防卡顿浏览、精准搜索、重点星标与多格式导出。
```

### 详细描述

```text
Polaris 帮你缓解超长 AI 对话带来的浏览器卡顿与无尽翻找。在 ChatGPT、Claude、Gemini 等主流对话网页中，它会在侧边栏生成清晰的结构化导航，并在页内提供紧凑的快捷入口，实时显示问答轮次与章节数，随时一键展开。

目录（Table of Contents）按你的每次提问自动归纳标题、列表与表格，点击任意条目即可精确滚回原网页位置。

大纲（Outline）提供可展开的沉浸阅读视图：调整窗口宽度时自动保持段落阅读位置不漂移，支持一键复制单章节或整条回答。

精准分类搜索：支持按全部内容、个人提问、AI 回答、正文或已星标筛选结果，并提供逐条命中上下跳转，不再靠肉眼盲找。

重点星标（Pin）：按键盘 P 键或点击星标即可收藏关键结论与代码块，在长会话中随时回看重要节点。

专为超长会话打造：开启长对话模式后，即使网页自动折叠了早期历史记录，前序内容依然可读可搜，并配合屏外渲染优化降低页面卡顿。会话过长时，可一键复制「续聊上下文（Handoff Prompt）」在新窗口无缝继续，或导出为 Markdown、HTML 与排版清晰的 PDF 文件。

透明的 Free 与 Pro 方案：安装即可免费使用前 2 个支持平台，并包含每日长对话模式、常规导出与续聊及 PDF 体验额度（每会话免费星标 3 条）。Polaris Pro 为一次性买断（最多激活 3 台设备，无订阅费），解锁全部支持网站、无限长对话与星标、以及仅导出已星标内容。

界面自动匹配明暗主题，所有对话数据仅在浏览器本地处理，绝不上传第三方服务器。完整支持站点与说明见官网：https://polaris-ai.work/zh/
```
