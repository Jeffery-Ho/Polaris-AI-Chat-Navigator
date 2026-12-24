# Builds

## Build Rule

- Record each code or documentation change with the next build number (an integer from 1 to 999). Set `version_name` to `x.y.z(build)` in `manifest.build.json`.
- During development, documentation changes and small UI fixes may keep `version`. Significant bug fixes increment patch, regular features increment minor, and architectural changes or major features increment major.
- Treat the Chrome, Edge and Firefox packages produced by a release as store candidates. Use one shared numeric `version` strictly greater than the highest `version` previously uploaded to Chrome Web Store, Edge Add-ons, or Firefox AMO—including published versions, pending reviews, rejected submissions, and saved store drafts. Compare the numeric components in order.
- Chrome Web Store and Microsoft Edge Add-ons reject any upload whose `manifest.json` `version` matches or is lower than an already-uploaded package (for example, `1.10.0(486)` cannot be re-uploaded to replace `1.10.0`). Incrementing only the build number in `version_name` does not qualify as a store update; always advance at least patch (e.g. `1.10.0` → `1.10.1`) alongside the next `build` before packaging a replacement ZIP.
- Before distributing the ZIPs, verify the root `manifest.json` in each browser package contains the chosen `version`. Report the version and build together.
- A store release is not complete until the changes on `hos-mbp14` are committed, merged into `main` (running `Offline acceptance` and publishing the `Latest` GitHub Release `v<version>-build.<build>` with `Polaris-AI.zip` so the website ZIP download updates), and synced to `polaris-landing` (`site-version.json`, `index.html`, `zh/index.html`, release notes, and ECS deployment).

## 490
- Date: 2026-12-24
- Version: 1.11.0
- Summary: Fix branch-pruning edge cases during older backfill and delayed same-ID updates, optimize branch indicator scanning and semantic stripping, fix on-page dual-branch and AI branch badge jumps, and avoid descendant scans on outer mutation targets.

## 489
- Date: 2026-12-23
- Version: 1.11.0
- Summary: Restyle the milestone rating nudge after the pre-1.0 settings rating card: star icon, bold prompt, full-width accent action, and a corner close button.

## 488
- Date: 2026-12-22
- Version: 1.11.0
- Summary: Detect DOM conversation branch indicators (e.g. `2/2`) without polluting message text, show clickable branch badges on Makers, prune replaced branch history on prompt edits or branch switches so duplicate headings always jump to the active branch, and annotate saved branch paths and branched turns in Markdown/HTML/text exports.

## 487
- Date: 2026-12-15
- Version: 1.10.1
- Summary: Merge the separate Body search filter into unified All / You / AI / Pinned indexed message-body search in standard mode, update store-safe short/detailed listing copy, add Chrome/Edge store monotonic-version rules to `builds.md`, `CLAUDE.md`, and `store-listing.md`, and bump the shared store version to `1.10.1(487)` for store re-upload compliance.

## 486
- Date: 2026-12-14
- Version: 1.10.0
- Summary: Upgrade the in-page launcher card with the Polaris brand wordmark and live chat metrics, add search scope pills and occurrence-level prev/next navigation, preserve chapter reader paragraph anchors across resize/updates, add per-route Maker/chapter pinning (Free limit 3/chat) with Pro pinned-only export, daily Handoff/PDF trial with unlimited Pro unlock, standard-mode search conversion prompt, and a milestone rating nudge.

## 485
- Date: 2026-12-14
- Version: 1.9.2
- Summary: Optimize store listing descriptions, remove blocking cold-start onboarding/platform prompts in favor of auto-binding the first two visited platforms, add an optional in-page sidepanel launcher capsule, and add a 1-chat/day free long-conversation mode trial with an inline unloaded-history banner.

## 484
- Date: 2026-12-10
- Version: 1.9.2
- Summary: Bump the shared store version to 1.9.2 and update offline QA scripts to activate Pro for cross-platform acceptance after trial removal.

## 483
- Date: 2026-12-09
- Version: 1.9.1
- Summary: Point license email readers to the website FAQ (English /faq/, Chinese /zh/faq/) in the help section.

## 482
- Date: 2026-12-09
- Version: 1.9.1
- Summary: Replace the license email Discord text link with a centered icon row linking to Discord and the Polaris website.

## 481
- Date: 2026-12-09
- Version: 1.9.1
- Summary: Point the license email support contact to support@polaris-ai.work and add a Discord icon link, served as a PNG badge from the license Worker at /email/discord.png.

## 480
- Date: 2026-12-09
- Version: 1.9.1
- Summary: Redesign the production license delivery email as a rich HTML layout with a gray backdrop, white cards per language, a large title, an install link, the Polaris icon, and the license in a dashed monospace code box.

## 479
- Date: 2026-12-02
- Version: 1.9.1
- Summary: Replace the release notice support heart with a browser-aware store rating icon link and convert Email feedback and GitHub Issue links into icon buttons.

## 478
- Date: 2026-12-02
- Version: 1.9.1
- Summary: Align the release notice dialog layout, header icon button, spacing, and footer action hierarchy with the onboarding dialog.

## 477
- Date: 2026-12-02
- Version: 1.9.0
- Summary: Remove the 7-day trial in favor of Free + lifetime Pro, streamline onboarding with a Pro comparison step and inline checkout, add a header Pro button, and offer direct checkout from restricted platform and export-limit prompts.

## 476
- Date: 2026-12-01
- Version: 1.8.4
- Summary: Recognize the new ChatGPT assistant response body in Makers, Outline, search, and export.

## 475
- Date: 2026-12-01
- Version: 1.8.3
- Summary: Improve long conversation performance and availability visibility with mounted/retained Maker status indicators, incremental outline caching with soft rich-record compaction, tighter backfill image waits, and optional off-screen CSS rendering containment.

## 474
- Date: 2026-11-30
- Version: 1.8.2
- Summary: Fade the background beneath the sticky window search bar.

## 473
- Date: 2026-11-30
- Version: 1.8.1
- Summary: Simplify the export dialog copy.

## 472
- Date: 2026-11-30
- Version: 1.8.1
- Summary: Refine the export dialog and synchronize its state across tabs.

## 471
- Date: 2026-11-30
- Version: 1.8.0
- Summary: Refresh the bilingual update notes.

## 470
- Date: 2026-11-30
- Version: 1.8.0
- Summary: Count completed Free exports across tabs and conversations each local day.

## 469
- Date: 2026-11-30
- Version: 1.7.0
- Summary: Describe unlimited Markdown and HTML exports in the Pro update notes.

## 468
- Date: 2026-11-30
- Version: 1.7.0
- Summary: Use the Polaris license domain and preserve production billing state across the host change.

## 467
- Date: 2026-11-30
- Version: 1.7.0
- Summary: Determine the regional lifetime price from the current network automatically.

## 466
- Date: 2026-11-30
- Version: 1.7.0
- Summary: Use regional lifetime pricing throughout and after the trial.

## 465
- Date: 2026-11-26
- Version: 1.6.11
- Summary: Document shared store version selection and packaged manifest verification.

## 464
- Date: 2026-11-26
- Version: 1.6.11
- Summary: Increment the Chrome Web Store update version for the Maker position fixes.

## 463
- Date: 2026-11-25
- Version: 1.6.10
- Summary: Restore each conversation’s Maker scroll position after switching browser tabs.

## 462
- Date: 2026-11-25
- Version: 1.6.10
- Summary: Preserve Maker position when refreshing the current conversation index.

## 461
- Date: 2026-11-24
- Version: 1.6.10
- Summary: Add offline release acceptance and independent live-site smoke checks.

## 460
- Date: 2026-11-24
- Version: 1.6.10
- Summary: Reveal the sidebar header when scrolling back through earlier content.

## 459
- Date: 2026-11-24
- Version: 1.6.10
- Summary: Keep the image viewer close button visible over white photos.

## 458
- Date: 2026-11-24
- Version: 1.6.10
- Summary: Extend the image zoom viewport to every edge of the viewer.

## 457
- Date: 2026-11-24
- Version: 1.6.10
- Summary: Center the image viewer close icon within its circular button.

## 456
- Date: 2026-11-24
- Version: 1.6.10
- Summary: Open the selected Maker thumbnail in a single-image viewer with enter and exit transitions.

## 455
- Date: 2026-11-24
- Version: 1.6.10
- Summary: Recognize ChatGPT upload previews with localized labels or attachment content URLs in User Makers.

## 454
- Date: 2026-11-24
- Version: 1.6.9
- Summary: Export loaded conversation messages when the index is empty.

## 453
- Date: 2026-11-24
- Version: 1.6.8
- Summary: Keep file export available when clipboard writes fail.

## 452
- Date: 2026-11-24
- Version: 1.6.7
- Summary: Release ChatGPT’s follow-latest behavior when a Maker navigates the virtual transcript.

## 451
- Date: 2026-11-24
- Version: 1.6.6
- Summary: Resolve ChatGPT Maker jumps from live turn placeholders and the edges of windowed transcripts.

## 450
- Date: 2026-11-24
- Version: 1.6.5
- Summary: Stop automatic backfill before Maker navigation and use a single recorded position to remount an earlier message.

## 449
- Date: 2026-11-24
- Version: 1.6.4
- Summary: Locate earlier TOC entries silently through the native list and wait for delayed rows to mount.

## 448
- Date: 2026-11-24
- Version: 1.6.3
- Summary: Fix incomplete long conversation lists when virtualized windows repeat or history loads slowly, and resume interrupted reads from the saved position.

## 447
- Date: 2026-11-23
- Version: 1.6.2
- Summary: Remove the persistent indexed-message count below the Maker list.

## 446
- Date: 2026-11-23
- Version: 1.6.1
- Summary: Show the existing recognition hint under replies whose Makers are all filtered out while the index is empty.

## 445
- Date: 2026-11-20
- Version: 1.6.0
- Summary: Limit each Pro license to 3 active browsers and let a full license deactivate one from a list.
- Notes: The production Worker counts active `installation_hash` rows per license. Migration `0002_activation_limit.sql` adds `browser`/`os` columns and two triggers that abort an insert or a reactivation once a license holds 3 active rows, so concurrent redeem/claim cannot exceed the limit; an installation that is already active reuses its slot even when full. A full license returns `409 { error: "activation_limit_reached", limit: 3, activations }`. `POST /api/licenses/release` frees a slot with the license key or the installation's paid purchase; `POST /api/licenses/deactivate` with `activationId` removes another browser from an active one. A released row keeps its credential hash so `validate` answers `reason: "deactivated"`, and its generation bump stops the old credential from returning. `validate` and activation responses carry the browser list. The client sends a browser/OS label from client hints (profile names are not readable), passes known error codes through billing-service, billing-messages and the sidepanel, and maps unknown ones to the unavailable message. Sidepanel copy replaces "unlimited devices"/"this device" with "up to 3 browsers"/"this browser", renames long-conversation indexing to long conversation mode, adopts the POL-16 store summary on the settings card, expands the feature comparison to match the website plans (TOC reach, long conversation mode, outline export, local-only, theme and settings, activated browsers), and adds the full-license picker, the settings browser list and the remotely deactivated notice. The license email and plan `maxActivations` now say 3.
- Validation: Worker tests cover the 3-browser limit, reuse when full, release and replay, the reason on a released credential, and racing activations (new and reactivated); client tests cover error codes, release and remote deactivation; sidepanel tests cover specific redeem errors, the full-license picker for redeem and claim, and the settings list. `pnpm check`, `pnpm build`, `pnpm test` (783) and `pnpm license:check` (13) passed. The sidepanel screens were checked in light and dark themes on a local preview page that renders the real component with mocked responses, not in a loaded extension. On 2026-11-20 `0002_activation_limit.sql` was applied to the remote `polaris-license-production` D1 (no license held more than 3 active rows beforehand; columns, index and both triggers verified) and the Worker was deployed as version `48cf3ebe-b6c9-4851-8ae6-c68aebe862d9`; `/health` reports `billingReady: true` and `/api/catalog` reports `maxActivations: 3`. A production run with an operator-granted test license passed every step: two test installations filled the license to 3 alongside the owner's browser, a fourth got the 409 with the list, an active installation re-redeemed while full, release freed a slot (a replay freed nothing), the released installation got `reason: "deactivated"`, and the test activations were removed afterward, leaving only the owner's browser. The license email was then rewritten as bilingual text and HTML with activation steps, the 3-browser rule, a product summary and support channels (`jefferyho.build@gmail.com`, GitHub issues), and deployed as version `883a555b-d717-46c8-9b69-5df62f802d10`; it has not been received in a real inbox yet. Dia's brand detection through client hints is untested.

## 444
- Date: 2026-11-18
- Version: 1.5.18
- Summary: Declare English and Simplified Chinese through `_locales` so stores detect both languages.
- Notes: The manifest had no `default_locale` and no `_locales/` folder, with name, description and action title hardcoded in English, so the stores listed English only; the sidepanel's runtime zh/en switching in `src/i18n.js` is invisible to them. `public/_locales/en` and `public/_locales/zh_CN` now hold `extName`, `extDescription` and `actionTitle`; `manifest.build.json` sets `default_locale: "en"` and references them with `__MSG_*__`. The name stays `Polaris: AI Chat Navigator` in both locales; the Chinese description is the short description drafted in `seo.md`. Conversation exports read the app name from `chrome.i18n.getMessage("extName")`, because Chrome's `runtime.getManifest()` returns the unsubstituted `__MSG_extName__`.
- Validation: Added `test/manifest-locales.test.js` (locale keys match, referenced keys exist, length limits, packaged manifest keeps the placeholders, export app name source) and updated the action title assertion and sidepanel `chrome.i18n` mock; syntax checks, production build and full test suite passed. Store language detection appears only after a new package is uploaded and approved.

## 443
- Date: 2026-11-18
- Version: 1.5.17
- Summary: Point the sidepanel release notes link, the Settings privacy policy link and both support links at the live website pages.
- Notes: "See all release notes" opened `https://polaris-ai.work/v2/release-notes/`, which returns 404; it now opens `https://polaris-ai.work/release-notes/`. Settings → Privacy Policy and the README opened an outdated GitHub Pages copy (effective October 30, 2026) that differs from the website policy (updated November 12, 2026); both now open `https://polaris-ai.work/privacy.html`. The Settings header support link and the release notice support button opened `https://jeffery-ho.github.io/polaris-landing/entry/extension/`, which redirects to the outdated GitHub Pages landing; both now open `https://polaris-ai.work/entry/extension/`, which keeps the same `polaris_extension` attribution and redirects to the website.
- Validation: Updated the sidepanel integration and support link assertions and added a release notice support link assertion; syntax checks, production build and full test suite passed. Both target URLs returned HTTP 200 on 2026-11-18.

## 442

- Date: 2026-11-17
- Version: 1.5.16
- Summary: Identify current ChatGPT turns by `data-turn-key` so jumps to unmounted retained Makers reach them.
- Notes: Inspecting the reported conversation on chatgpt.com showed that ChatGPT no longer renders `data-message-id`, `data-turn-id` or placeholder rows: off-screen turns are removed from the DOM and re-added within 50 ms of scrolling into view. Turns carry only `data-turn-key` and `data-chatgpt-search-message-ids`, three to nine levels above the `MarkdownRoot-*` answer and user bubble, so every message got a temporary DOM ID that changed on remount and the jump stopped at `list-start` with the target in view. Identity now also falls back to the nearest `data-turn-key`, then `data-chatgpt-search-message-ids`; the role prefix keeps a turn's prompt and answer apart. The 2 s list-edge wait added in 1.5.15(441) rested on a wrong diagnosis and is removed.
- Validation: Added a regression test modeled on the observed DOM (prompt and answer keep their IDs after the turn is removed and re-added; fails without the fix); syntax checks, production build and full test suite passed. Remount timing observed on the live conversation; the packaged extension was not run on it.

## 441

- Date: 2026-11-17
- Version: 1.5.15
- Summary: Wait at the list edge for a virtualized ChatGPT turn that renders shortly after it scrolls into view.
- Notes: A diagnostic log from a two-turn ChatGPT chat with very long answers showed every failed jump ending at `stage: list-start`, with the older turn mounting about 500 ms later. ChatGPT mounts only one of those turns at a time, and the jump gave up 150 ms after reaching the top. At the list's start or end the jump now waits up to 2 s for the row to render before giving up; that wait does not count as a stalled step.
- Validation: Added a regression test (the older row renders 500 ms after the top is reached); syntax checks, production build and full test suite passed. Not yet re-checked on the reporting ChatGPT conversation.

## 440

- Date: 2026-11-17
- Version: 1.5.14
- Summary: Keep deeply nested ChatGPT cards identifiable so jumps to their unmounted Makers can bring them back.
- Notes: Message identity came from a native ID found within six ancestors. Product cards and similar blocks in ChatGPT sit deeper, so they received a temporary DOM ID that changed every time the virtualized list remounted them; a jump to such a retained Maker never recognized the remounted message and fell back to the "original is not on the page" notice. Identity now falls back to the nearest `data-message-id` or `data-turn-id` ancestor that holds a single message. Failed jumps also record which step stopped the search (`stage`) in the diagnostic log.
- Validation: Added a regression test (an 8-level-deep card keeps its ID after remount) and stage assertions for failed and cancelled jumps; syntax checks, production build and full test suite passed. Not reproduced on a live ChatGPT conversation.

## 439

- Date: 2026-11-17
- Version: 1.5.13
- Summary: Keep the conversation route when jumping to a Maker on pages that declare a base href.
- Notes: Gemini declares `<base href="/">`, so the bare `#id` passed to `history.replaceState` resolved to `https://gemini.google.com/#id`; the path changed from `/app/<id>` to `/` and Gemini unmounted the conversation right after a Maker click. The hash is now written onto the current path and query, and the existing `history.state` is preserved.
- Validation: Added a regression test (page with `<base href="/">` keeps path and query after a Maker click); syntax checks, production build and full test suite passed. Not manually verified on a live Gemini page.

## 438

- Date: 2026-11-17
- Version: 1.5.12
- Summary: Republish the production license checkout under a new version number.
- Notes: Firefox Add-ons rejected the 1.5.11 upload with "Version 1.5.11 already exists": an earlier 1.5.11 Firefox package built from another branch had already been submitted there, and AMO never reuses a version number. Code is identical to 1.5.11(437); all browsers move to 1.5.12 to keep store versions aligned.
- Validation: Syntax checks, production build and full test suite passed; Chrome, Edge and Firefox packages reference only the production license service.

## 437

- Date: 2026-11-17
- Version: 1.5.11
- Summary: Send Pro purchases to the production license service instead of the test Worker.
- Notes: Store packages through 1.5.10 called `polaris-license-test.hexianji.workers.dev` and accepted only Stripe test Checkout sessions (`cs_test_`), so Pro could not be bought for real. The billing API and host permission now point at `polaris-license-production.hexianji.workers.dev` (health reports `env: production`, `billingReady: true`), and Checkout accepts only secure `cs_live_` sessions. Request URLs must stay on the configured origin. Routes, prices and license behavior are unchanged; the extension-side change is ported from the 1.0.1 live checkout branch. Billing state now records which license service it belongs to. An installation upgraded from a test-Worker build keeps its installation ID and platform choices but drops the test trial, test license and pending test purchase, then registers with the production service (a new seven-day trial); without this, its production plan, checkout and redeem requests would fail with `invalid_installation`.
- Validation: Syntax checks, production build and 754 tests passed. New tests cover migrating test-Worker billing state (fails without the reset), the production billing config, host permission validation, live-only Checkout, and a package scan that fails if the test Worker or Stripe test keys ship in `dist/`.

## 436

- Date: 2026-11-15
- Version: 1.5.10
- Summary: Jump to retained Makers whose original the website's list has unmounted.
- Notes: Location used to read the mounted page only, so a retained Maker in a virtualized ChatGPT list reported "The original is not on the page", contradicting a Maker list that should always be navigable. The index now records where each message last sat in its scroller. A jump the user asks for scrolls the website's list to that position, waits for the row to render within the existing mount bound, then steps toward the target by conversation order for as long as it keeps getting closer (8 steps without progress end it; 20 s outer bound). A jump during backfill stops the backfill, which can be continued, and then proceeds. With backfill consent the jump may press the site's own "load earlier" control when the target is older than anything the list can scroll to, once per stretch without progress. It never calls a website API, stops on wheel, pointer, touch or key input, and restores the reader's position only when the message no longer exists on the site, in which case Read in Outline is still offered.
- Validation: Syntax checks, production build and full test suite passed. New tests cover the jump to a recorded position, a jump during backfill, a jump through the site's load earlier control with consent (fails without it), the bounded search with restore, user input stopping the search, and a packaged backfilled 80-turn virtualized chat jumping to its first answer and an image Maker (fails without the search).

## 435

- Date: 2026-11-14
- Version: 1.5.9
- Summary: Backfill keeps more images and file labels from long ChatGPT conversations.
- Notes: Virtualized rows unmount once scrolled past, so an in-view image that had no source yet was lost for good. Each backfill step now also waits, within the existing 2 s mount bound, while an in-view message image has no source at all; a source that never arrives holds a given scroll position only once. ChatGPT answers now label code interpreter `sandbox:` file links (name only, falling back to the path's filename when the link text is a sentence) and generated file cards inferred from an icon plus a filename; citation chips and code block headers are excluded. A ChatGPT user upload shown only as "Uploaded an image" without a mounted thumbnail keeps that label as an attachment. Inserting or removing the backfill cover no longer counts as a page mutation. No network requests, consent, masking, stop or budget behavior changed.
- Validation: Syntax checks, production build and full test suite passed. New tests cover backfill on a virtualized list whose images receive their source only after the view rests (fails without the wait), the bounded wait and stop under a never-loading image, sandbox links, inferred answer file cards, false-positive guards and the upload label.

## 434

- Date: 2026-11-13
- Version: 1.5.8
- Summary: Redesign the backfill cover shown over the website's conversation.
- Notes: The cover used a bare line of text and an outlined button styled by the page. It now renders a centered card inside a Shadow DOM, so site CSS cannot restyle it: the Polaris icon, a "Loading earlier messages" title, a separate live count, a looping skeleton of messages arriving from above, a "Scroll or click the page to stop" hint and a pill Stop button. The card follows the page background's luminance for light or dark colors and disables its motion under reduced motion. Masking, opacity restoration and stop behavior are unchanged.
- Validation: Syntax checks, production build and full test suite passed, including new mask tests for shadow isolation, copy, live updates, stop, theme and removal. Checked on a mock chat page in light and dark themes with hostile page button styles.

## 433

- Date: 2026-11-13
- Version: 1.5.7
- Summary: Show one image Maker per ChatGPT generated image instead of one per stacked layer.
- Notes: ChatGPT renders each generated image as three stacked <img> layers with the same source inside [data-image-gen-result]. Only the first layer is parsed as an image, so the Maker list, Outline, search records and image location ordinals no longer triple each generated image. Repeated sources elsewhere (for example the same upload twice in one message) are unchanged. The reported project chat could not be inspected without signing in, so its missing image Makers are not confirmed fixed.
- Validation: Syntax checks, production build and 734 tests passed. A fixture captured from a live ChatGPT image generation turn covers default and long conversation modes, plus a two-image grid.

## 432

- Date: 2026-11-12
- Version: 1.5.6
- Summary: Rename "Follow the page" to "Standard mode" so it pairs with Long conversation mode.
- Notes: The default reading mode in Preferences is now "Standard mode" / 「标准模式」, matching the "... mode" naming of Long conversation mode. Behavior and the stored `historyMode: "default"` value are unchanged. README and the privacy policy use the new name; past What's New entries keep the name they shipped with.
- Validation: Syntax checks, production build and full test suite passed, including a mode-name assertion.

## 431

- Date: 2026-11-12
- Version: 1.5.5
- Summary: Stack the Preferences reading-mode cards as full-width rows.
- Notes: Follow the page and Long conversation mode return to one card per row, so each title, the Recommended badge and the one-line description fit on single lines instead of wrapping in half-width columns. Card padding and copy are unchanged.
- Validation: Syntax checks, production build and full test suite passed. Checked in a local preview of the built sidepanel in light and dark themes.

## 430

- Date: 2026-11-12
- Version: 1.5.4
- Summary: Mark Long conversation mode as recommended in Preferences.
- Notes: The Long conversation mode card shows a "Recommended" / 「推荐」 pill badge after its title, styled like the existing trial badge. Selection, Pro gating and backfill consent are unchanged.
- Validation: Syntax checks, production build and full test suite passed, including a badge assertion. Checked in a local preview of the built sidepanel in light and dark themes.

## 429

- Date: 2026-11-12
- Version: 1.5.3
- Summary: Compact the Preferences cards and remove redundant copy.
- Notes: Long conversations drops the "Current chat" label and the footnote about backfill and storage; the chat title is one truncated line with the full title on hover. The two reading modes sit side by side as compact cards with one-line descriptions, and the automatic backfill toggle uses a one-line summary while the full disclosure stays in the first-time consent prompt. The mode legend is now visually hidden as intended (`.sr-only` was undefined). Content recognition options render as compact option cards in wrapping rows instead of boxed, row-per-option lists.
- Validation: Syntax checks, production build and all 732 tests passed. Checked Preferences in a local preview of the built sidepanel in light and dark themes.

## 428

- Date: 2026-11-12
- Version: 1.5.2
- Summary: Fix the centered platform switcher being clipped by the pinned search bar.
- Notes: Since the main header became static, the 38px switcher, its chevron badge and shadow overhung the header and were painted under the opaque sticky search bar. The main header now stacks above the search bar until the bar is stuck, then drops back so the overhang never covers the stuck bar.
- Validation: Syntax checks, production build and full test suite passed, including a new stacking regression test. Checked the switcher at rest and while stuck in a local preview, light and dark themes.

## 427

- Date: 2026-11-12
- Version: 1.5.1
- Summary: The pinned sidepanel search bar shows its divider and a soft shadow only while stuck.
- Notes: At rest the brand row, search bar and tabs read as one header without an extra divider between the search bar and tabs. Once the main header has scrolled away, the sidepanel root gets `data-search-stuck`, and the search bar fades in its bottom border and a light shadow; scrolling back to the top removes them. Settings has no pinned search bar. Reduced motion keeps the existing near-instant transitions.
- Validation: Syntax checks, production build and full test suite passed, including a new test for the stuck state. Checked in a local preview of the built sidepanel in light and dark themes.

## 426

- Date: 2026-11-12
- Version: 1.5.0
- Summary: Backfill unmounted messages in long conversation mode beneath a mask, with explicit consent and compliance guardrails.
- Notes: Automatic backfill needs the user's explicit decision when long conversation mode is first enabled (granted, declined, or later via a settings switch); undecided or declined keeps passive retention only. Shared conversations never backfill. It renders turns the website has already delivered to the browser by scrolling only the website's own message container (older first, then newer) or pressing its own load-earlier control, while the list is transparent beneath a still Polaris cover, then restores the reader's message offset, including when a virtualized list remounted it. Each step waits for in-view virtual-list placeholders to render (up to 2 s). It runs once per index and only while the page is visible; wheel, pointer, touch or key input stops it; a 90 s active / 600-step budget pauses it with a resumable checkpoint. Exports wait for a running backfill. Reaching either end is not treated as complete history. No website API, credentials, request interception or persistence. Measured on a 358-turn ChatGPT share page: scrolling its virtualized list requested no conversation data, only images, files and the site's own telemetry.
- Validation: Syntax checks, production build and full test suite passed. Tests cover consent states, shared-chat exclusion, an 80-turn virtualized ChatGPT fixture with delayed mounting, unmounting and many images (no duplicates after remounts, oldest and newest answers indexed, masked-only scrolling, exact restoration, zero network calls), hidden-page pause, pending-mount detection, user stop and resume, timeout, dispose and both locales. Installed-extension acceptance on the user's own ChatGPT and Gemini chats is pending.

## 425

- Date: 2026-11-12
- Version: 1.4.0
- Summary: Render readable Maker batches during initial long-conversation indexing and align the sidebar once.
- Notes: Long conversation mode stays off by default. The initial non-empty index publishes readable batches beneath its progress card; exports remain unavailable until indexing finishes. The Maker sidebar starts at the earliest indexed content once per index generation and preserves the reader's position through subsequent batches. Default mode and Outline are not auto-scrolled. Indexing and sidebar alignment do not send website navigation commands or scroll the website conversation. Existing ready-index updates remain atomic.
- Validation: Syntax checks, Chrome and Firefox production builds, and 718 tests passed. Controlled index batches, packaged readable partial snapshots, zero website scroll calls, one-time sidebar alignment, default-mode preservation and deferred alignment from Outline are covered. WORK was initially disabled and then enabled by the user; the last verified installed version was 1.3.2(424). Browser state fences and repeated native tool timeouts prevented confirming the 425 reload or live acceptance.

## 424

- Date: 2026-11-12
- Version: 1.3.2
- Summary: Restore initial long-conversation feedback after page refresh and late sidepanel opening.
- Notes: An empty page shell no longer consumes the first non-empty indexing progress when website messages mount later. A sidepanel first receiving an already-completed non-empty index shows completion feedback without inventing a loading phase. Empty indexes and subsequent incremental snapshots do not show completion feedback. History loading behavior is unchanged; automatic history completion is under discussion only.
- Validation: Syntax checks, Chrome and Firefox production builds, and 715 tests passed. Both the delayed-DOM refresh replay and late-sidepanel regression failed before the fix and passed afterward. Reloaded 1.3.2(424) in Dia WORK and returned to the reported share URL. Live card presentation remains unverified because native UI actions encountered focus changes and a noWindowsAvailable error.

## 423

- Date: 2026-11-12
- Version: 1.3.1
- Summary: Make long-conversation progress visible when enabling the mode, including small loaded batches.
- Notes: Publish the first real indexing state immediately so snapshot coalescing cannot erase it. Enabling Long conversation mode returns from Preferences to the content at the top. Once indexing finishes, show a completed card for 800 ms while making the list available immediately. Later updates do not restart the card; changing the source, mode or settings cancels pending feedback. Keep the existing passive loaded-DOM boundary.
- Validation: Syntax checks, Chrome and Firefox production builds, and 713 tests passed. The packaged seven-message replay now delivers loading before completion. Sidepanel tests cover both languages, completion feedback, immediate list availability, repeated mode changes and source cancellation. WORK was reloaded to 1.3.1(423) during validation; the final share-page interaction remains unverified because browser focus repeatedly changed and computer-use requests timed out. Reload the final package before host-page acceptance.

## 422

- Date: 2026-11-12
- Version: 1.3.0
- Summary: Read retained replies, process DOM updates incrementally and rebuild the current index explicitly.
- Notes: Unmounted TOC and search targets offer Read in Outline, using only retained message content; Back to TOC restores the query and list position. Batch page mutations and reuse unchanged message ASTs and normalized index records. Keep initial progress while later updates remain non-blocking. Settings offers confirmed Clear and rebuild this index, discarding retained history before parsing mounted DOM; stale commands cannot reset another conversation. Retry reading appears for failed reads only. Keep private interfaces, request interception, automatic history loading and persistent conversation storage absent. Track subsequent search, anchor and scope work in todo.md.
- Validation: Syntax checks, Chrome and Firefox production builds, and 709 tests passed. Local browser fixtures verified both themes, Chinese/English, 320px/400px, retained reading, scroll restoration and reset confirmation. A 500-message / 10-update simulation normalized 10 messages instead of 5,000; whole-website performance and installed-extension acceptance remain unverified.

## 421

- Date: 2026-11-11
- Version: 1.2.2
- Summary: Restore the long-conversation progress cover above the Maker list.
- Notes: Reuse the reading card and skeleton from 1.0.1, with loaded-message processing counts, the chat title and a reading-preferences shortcut in both content tabs. An empty failed read offers a retry for the current conversation; retained partial content remains readable. Initial DOM indexing publishes actual processed-message counts. Later page updates do not show the cover again. Keep passive DOM reading and the existing history-loading boundary.
- Validation: Syntax checks, Chrome production build and 702 tests passed. Local browser fixtures verified both themes at 320px and 400px, progress updates, scoped retries and cover removal. Installed-extension behavior remains unverified.

## 420

- Date: 2026-11-11
- Version: 1.2.1
- Summary: Remove automatic history loading and retain only messages already loaded by the page.
- Notes: Deleted DOM history scans, pagination clicks and missing-target rehydration. Follow the page now removes unmounted messages, while Long conversation mode retains them in current-page memory for navigation, search and export. Legacy complete-reading preferences migrate without starting a task. Re-read only reparses mounted DOM. Private ChatGPT/Gemini API readers remain removed, and startup deletes the old extension-owned conversation cache without reading it. Updated settings, Pro copy, export scope, README and privacy policy to describe the loaded-message boundary.
- Validation: Chrome and Firefox production builds; regression coverage for passive packaged content, migration, mode changes, missing originals and old-cache deletion. These checks do not establish platform approval or the cause of any account restriction.

## 419

- Date: 2026-11-11
- Version: 1.2.0
- Summary: Long-conversation reading becomes a two-mode, DOM-only setting; private website interfaces are removed.
- Notes: Removed the ChatGPT and Gemini page bridges that called private backend APIs, read the session token, and reverse-engineered webpack/React internals. ChatGPT and Gemini now use the same DOM-based conversation index as other platforms. "Read the whole conversation" mode auto-loads the full history for the current chat by scrolling the page's own history loader, while "Follow the page" (default) reads only loaded content; both reset when switching chats. Removed the local conversation cache and its 100 MiB IndexedDB storage. Privacy policy updated to match.

## 418

- Date: 2026-11-10
- Version: 1.1.0
- Summary: The sidepanel main header scrolls away and only the search bar stays pinned while scrolling.
- Notes: The brand row and navigation/chapters tabs now scroll up with the content instead of staying frozen. While scrolling, the search bar sticks to the top; scrolling back to the top restores the full header. Locating a Maker, jumping from a search result, and virtual TOC scrolling now measure the pinned search bar instead of the full header.

## 417

- Date: 2026-11-09
- Version: 1.0.0
- Summary: Release Polaris 1.0 with the Pro status page and recent update notes.
- Notes: Pro owners now see the clay closing card (star, Keep exploring, Return to Polaris, Active · Unlimited devices) at the top, with Deactivate this device inside the card. The visible heading, status line, unlocked note and duplicate return button are removed; the page heading stays for screen readers and focus. Pro owners no longer see the Already have a license? link or the trial FAQ. Add the 0.111.0 What's New entry so update notes no longer fall back to generic copy. Settings What's New now lists the three most recent feature notes and links to the full release notes at polaris-ai.work/v2/release-notes/.
- Release notes: Show the full 1.0.0 version in the update dialog and Settings. The website keeps the previous release entries and dates.

## 416

- Date: 2026-11-09
- Version: 0.111.0
- Summary: Celebrate Pro license activation with a one-shot confetti burst and concise copy.
- Notes: The success screen now centers a popping Pro star, a short title and lead, and a single Start exploring action. Small curled ribbons, balls, strips and stars burst outward from the star center and falls under gravity once on entering the screen, is aria-hidden, removes itself after 3.4s, and is skipped under reduced motion.

## 415

- Date: 2026-11-06
- Version: 0.110.5
- Summary: Recognize Claude's observed MessageAttachmentsFile cards and CardLink filenames.
- Notes: Live validation found file cards without document icons and a CardLink title carrying the complete filename. Read these explicit semantics once per attachment, omit the duplicate caption and MD badge, and retain native card location. Replace the packaged Claude fixture with the observed DOM structure.

## 414

- Date: 2026-11-06
- Version: 0.110.4
- Summary: Retain Claude attachments outside the user prompt body and locate their native cards.
- Notes: Read the full UserMessage envelope while limiting question text to the prompt body. Preserve attachment-only turns and full filenames exposed by file-button accessible names. Make indexed attachment tags independent native buttons that locate their own cards without toggling the question group, including repeated filenames. Keep timestamps and message actions out of question titles.

## 413

- Date: 2026-11-06
- Version: 0.110.3
- Summary: Recognize native user file cards without mixing file metadata into labels.
- Notes: Detect filename and size/type rows in native attachment cards, including generated class names and truncated labels. Keep question text separate from file tags, omit file sizes and type captions from names, and resolve attachment navigation through the same DOM reader. Cover Qwen, DeepSeek, Doubao and Grok card structures, duplicate files and ordinary-text exclusions.

## 412

- Date: 2026-11-06
- Version: 0.110.2
- Summary: Refresh store descriptions with Table of Contents and Outline terminology.
- Notes: Replace the outdated page-edge package summary, keep shared marketplace copy locally, and document Chrome keyword-spam limits. Omit the supported-platform brand list from descriptions. Store edits are saved as drafts only for this update; no new package is uploaded or submitted.

## 411

- Date: 2026-11-06
- Version: 0.110.1
- Summary: Separate the full-conversation mode tag from the preferences button.
- Notes: Show Full conversation is on as a non-interactive status tag and keep Change preferences as a separate outlined action. Use a wrapping row at narrow widths and preserve the existing preferences destination and reading lifecycle.

## 410

- Date: 2026-11-06
- Version: 0.110.0
- Summary: Add a permanently dismissible changelog tip to the empty sidepanel.
- Notes: Show recent release highlights in a floating card at the bottom of the start page and reopen the existing update dialog from View changelog. Store dismissal independently from release-read state, keep it across future versions, and synchronize it between sidepanels. Preserve the Settings entry and support English, Chinese, both themes and narrow sidepanels.

## 409

- Date: 2026-11-06
- Version: 0.109.4
- Summary: Show the conversation-reading preferences entry as an outlined button.
- Notes: Reuse the existing full-width secondary button style for the preferences action in the reading-status card. Keep the full-conversation status text and existing preferences destination, with centered wrapping text for narrow sidepanels. Include the preceding selection-count layout adjustment.

## 408

- Date: 2026-11-06
- Version: 0.109.3
- Summary: Move the free-platform selection count beside the title.
- Notes: Show the live selection count at the top right of the platform-choice heading in billing and onboarding. Remove the repeated Change anytime status line below the grid, while retaining the two-platform limit message and accessible selection announcements.

## 407

- Date: 2026-11-06
- Version: 0.109.2
- Summary: Stack platform-menu actions as full-width buttons and show a compact Trial badge.
- Notes: Use the existing secondary button for Change free platforms and the Clay primary button for Get Pro, with the actions arranged vertically. Replace the long trial status with a localized badge and retain the full-access explanation as its tooltip. Preserve platform switching, free-platform management and the existing Pro destination.

## 406

- Date: 2026-11-06
- Version: 0.109.1
- Summary: Hide the header platform switcher outside supported AI websites.
- Notes: Render the centered circular button only when the current page has a recognized supported platform. Remove the generic AI placeholder and close an open menu when leaving a supported site. Restore the actual platform icon on supported home and conversation pages, while keeping Settings and the empty-state platform shortcuts available elsewhere.

## 405

- Date: 2026-11-06
- Version: 0.109.0
- Summary: Add a default-list fallback beside Refresh page when full conversation reading fails.
- Notes: Use default list switches the existing global reading preference to Follow the page, stopping full-history reading and restoring the default list. Keep the action next to Refresh page, localize both the label and explanation, and remove the recovery actions when reading resumes or full reading is disabled.

## 404

- Date: 2026-11-05
- Version: 0.108.2
- Summary: Restore the centered circular platform switcher with a compact menu indicator.
- Notes: Return the platform icon to the horizontal center of the header. Keep equal button width and height at regular and narrow sizes, center the platform logo, and place the dropdown indicator in a small corner badge. Preserve hover, press, keyboard focus and expanded feedback without widening the circular control.

## 403

- Date: 2026-11-05
- Version: 0.108.1
- Summary: Place the platform switcher immediately to the left of Settings.
- Notes: Replace centered absolute positioning with a trailing flex layout, keeping an 8px gap between the platform and Settings controls at regular and narrow sidepanel widths. Preserve the platform menu and independent button targets.

## 402

- Date: 2026-11-05
- Version: 0.108.0
- Summary: Add onboarding platform choices and a platform switcher in the sidepanel header.
- Notes: Let Free users select two platforms at the end of onboarding and change them anytime. The header menu switches to existing tabs or opens a platform, with explicit free replacement and Pro paths for restricted platforms. Preserve full trial access, existing selections and local data. Save changes only after confirmation and retain the draft on failure. Existing users do not replay onboarding; Pro skips the two-platform step.

## 401

- Date: 2026-11-05
- Version: 0.107.0
- Summary: Extend structured conversation indexing and virtual lists across supported platforms.
- Notes: Keep the ChatGPT and Gemini readers and add a shared DOM reader for the other nine platforms. Preserve message order, native IDs, user/reply ownership, formatting, file names and image targets as mounted windows change. Fix Kimi paragraph titles, thinking-body exclusion and attachment labels. Read native history in both directions with cancellation and explicit coverage; keep unconfirmed history labeled as loaded content. Reuse virtual TOC and Outline, source navigation, user thumbnails and scoped export. Preserve existing platform recognition settings and account-scoped cache boundaries.

## 400

- Date: 2026-11-05
- Version: 0.106.2
- Summary: Restore the conversation export entry as a text button.
- Notes: Show Export or its Chinese label in the content-area toolbar and align its accessible name and tooltip. Preserve conversation copying, the export dialog and the prompt card's top-right copy icon.

## 399

- Date: 2026-11-05
- Version: 0.106.1
- Summary: Exclude Grok's screen-reader user role heading from Makers.
- Notes: Read user content separately from the native role heading so Maker titles, previews and user chapter titles omit the extra You label. Preserve actual prompts beginning with You, You said or YouTube, legacy message markup and the original page accessibility heading.

## 398

- Date: 2026-11-05
- Version: 0.106.0
- Summary: Add a copyable conversation handoff prompt to the export dialog.
- Notes: Place a small helper description above a distinct prompt card between format selection and the export action, without a heading. A top-right copy icon changes to a checkmark on success. Provide localized prompts that retain user and assistant context, recap the last three exchanges, and continue from the final message. Distinguish partial history, allow manual selection, and preserve format selection while reporting retryable clipboard failures.

## 397

- Date: 2026-11-05
- Version: 0.105.12
- Summary: Move full-conversation reading progress into the sidepanel above its loading skeleton.
- Notes: Remove the website status node and native-list placement dependency. Keep data reading and native preparation as separate steps, preserve message counts and scoped partial-read recovery, and show progress in both TOC and Outline only while complete mode is enabled. Reuse sidepanel theme tokens and hide the duplicate skeleton announcement.

## 396

- Date: 2026-11-04
- Version: 0.105.11
- Summary: Restore visible reading progress before native conversation messages mount.
- Notes: Confirm a conversation from API messages or mounted native text without waiting for the first history count; leave an unknown count blank. Gemini uses its final history list even while empty. Preserve empty-shell hiding, failed-read recovery and disabled host transitions. Keep the inline card sticky within the native scroll container so automatic scrolling cannot carry it out of view. Add packaged-content regressions for preparation before native messages mount and loading before the API returns.

## 395

- Date: 2026-11-04
- Version: 0.105.10
- Summary: Show the inline reading card directly in its final native conversation position.
- Notes: Wait for native message nodes and their final history list instead of temporarily mounting in main or chat-window. Disable host entry animations and transitions while retaining reading-step spinners, background loading and native rerender recovery.

## 394

- Date: 2026-11-04
- Version: 0.105.9
- Summary: Defer the inline full-conversation reading card until messages have been read.
- Notes: Keep zero-message requests running with sidepanel loading state, but do not mount a website progress card. Show the card after the first messages arrive, clear it when switching conversations, and preserve empty-failure recovery and both reading steps.

## 393

- Date: 2026-11-04
- Version: 0.105.8
- Summary: Refine inline reading status placement using the native Gemini history scroller.
- Notes: Anchor before messages mount, limit the card to 560px, and use 48px top spacing with 24px content padding to separate it from native top actions. Retain normal flow, focus and plugin compatibility.

## 392

- Date: 2026-11-04
- Version: 0.105.7
- Summary: Clarify official OpenAI API and OAuth authorization boundaries in the privacy policy.
- Notes: State that current website-history reading does not offer Responses inference or ChatGPT plan usage. Explain that OAuth plan permission does not grant conversation-history access and that local processing or user consent does not authorize access methods restricted by provider terms.

## 391

- Date: 2026-11-04
- Version: 0.105.6
- Summary: Simplify the export dialog footer to one export button and move closing to the top-right icon.
- Notes: Remove download-started feedback below the action; show retryable errors above format choices only when needed.

## 390

- Date: 2026-11-04
- Version: 0.105.5
- Summary: Describe export attribution as local export instead of content generation.
- Notes: Update both Markdown and HTML footers in Chinese and English while retaining the published app name and centered HTML alignment. Keep a concise no-upload statement without claiming that no local storage occurs.

## 389

- Date: 2026-11-04
- Version: 0.105.4
- Summary: Center inline reading status within the native conversation list and center HTML export attribution.
- Notes: Use the message-list container as the horizontal alignment reference, retain normal flow and existing vertical placement, and preserve Markdown attribution formatting.

## 388

- Date: 2026-11-04
- Version: 0.105.3
- Summary: Clarify the privacy policy's independent-tool status, third-party service boundaries and content-use responsibilities.
- Notes: Identify provider-owned trademarks; distinguish website-session history access from official developer API integration and provider permission. Explain separate provider policies, content rights and compatibility dependencies while preserving mandatory user rights. Use "user-visible" for conversation content so private chats are not described as publicly shared.

## 387

- Date: 2026-11-04
- Version: 0.105.2
- Summary: Harden complete-conversation reading and local exports, and align privacy disclosures with actual behavior.
- Validation: Syntax checks for 84 scripts, production build and 705 tests pass. WORK extension reloaded as 0.105.2(387); live rate-limit behavior and store-dashboard declarations are not part of automated test coverage.
- Notes: Apply server cooldowns to automatic and manual reads; project temporary ChatGPT snapshots before retention and expire them after 60 seconds; build Markdown from safe content while preserving code languages. Explain synchronized reading preferences, cache retention, full-conversation copying and local file export. Includes the concurrent inline reading-status changes from build 386.

## 386

- Date: 2026-11-04
- Version: 0.105.1
- Summary: Replace the full-page reading cover with an inline native-page status component.
- Notes: Keep two-step reading progress and recovery actions while removing fixed positioning, maximum z-index, main inert/busy mutation, automatic focus and viewport tracking. Recover the owned Shadow DOM node after native rerenders without modifying other extensions.

## 385

- Date: 2026-11-04
- Version: 0.105.0
- Summary: Complete Gemini history parity with native ID normalization, streamed-response refresh, incremental pagination, scoped caching, image and attachment indexing, native readiness and retry recovery.
- Validation: 338-turn share snapshot retains 676 messages and 3 user images; Dia WORK verified the complete share read, cache restoration and a signed-in two-message read. Native long-distance jumps and real streamed generation still require browser acceptance.
- Notes: Includes the concurrent export-attribution changes from build 384. Maker clicks remain in the native conversation.

## 384

- Date: 2026-11-04
- Version: 0.104.0
- Summary: Add published-app attribution to Markdown and HTML conversation exports.
- Notes: Resolve the name from the runtime manifest; localize and escape the footer while leaving copied text unchanged.

## 383

- Date: 2026-11-04
- Version: 0.103.0
- Summary: Align Gemini history with live refresh, account-scoped cache, media projection, native readiness and precise anchors, incremental history ingestion, retry cooldown and diagnostics.
- Notes: Maker navigation remains in the native conversation. Only projected content is persisted; credentials remain in the page context.

## 382

- Date: 2026-11-04
- Version: 0.102.1
- Summary: Limit conversation copying to Outline and align the export dialog with Polaris Clay.
- Notes: Use a single Export title with Newsreader typography, shared spacing tokens, and standard button states; remove the copied eyebrow.

## 382

- Date: 2026-11-04
- Version: 0.102.1
- Summary: Keep Gemini Maker clicks in the native conversation; remove automatic Outline navigation and load unmounted targets through the host scroll container.
- Notes: Cancel loading on conversation changes or user input; report unavailable or ambiguous targets without changing views.

## 381

- Date: 2026-11-04
- Version: 0.102.0
- Summary: Move conversation copying to the content toolbar and offer Markdown and HTML export after copying.
- Notes: Chapter menus retain chapter-only copying. Export uses source messages independent of chapter focus, filters and folding; incomplete indexes are blocked and DOM sources identify their loaded-content scope. PDF is not offered.

## 380

- Date: 2026-11-04
- Version: 0.101.0
- Summary: Add Gemini shared and signed-in conversation indexing, paginated history, full-text search, and virtualized chapter reading.
- Validation: Shared snapshot verified with 676 messages; signed-in RPC covered by pagination tests, pending authenticated browser acceptance.

## 379

- Date: 2026-11-04
- Version: 0.100.5
- Summary: Remove the sidebar dot fade for uniform contrast across the background.

## 378

- Date: 2026-11-04
- Version: 0.100.4
- Summary: Strengthen sidebar dots using the design system warm-neutral strong-border token.
- Notes: Preserve 22px spacing, 1px radius, and fading; inherit light and dark theme colors.

## 377

- Date: 2026-11-04
- Version: 0.100.3
- Summary: Add a right arrow to the recognition hint to signal navigation to Settings.

## 376

- Date: 2026-11-04
- Version: 0.100.2
- Summary: Render compact content-recognition guidance as a Maker row in the virtual list.
- Notes: Show after reply content exists without recognized entries; remove when recognized and respect collapsed groups.

## 375

- Date: 2026-11-04
- Version: 0.100.1
- Summary: Guide unrecognized-reply feedback to Content recognition settings without mentioning TOC.

## 374

- Date: 2026-11-04
- Version: 0.100.0
- Summary: Guide users to display settings and Outline when TOC has no reply entries.
- Notes: Explain that TOC does not show body text; provide direct settings and Outline actions.

## 373

- Date: 2026-11-04
- Version: 0.99.13
- Summary: Add a subtle tonal Clay gradient to the logo background for depth.
- Notes: Preserve the ivory mark and regenerate all PNG icon sizes from the SVG source.

## 372

- Date: 2026-11-04
- Version: 0.99.12
- Summary: Match Outline hover colors to TOC using the shared muted background token.
- Notes: Apply consistent row, disclosure, action, and menu hover colors in both themes.

## 371

- Date: 2026-11-04
- Version: 0.99.11
- Summary: Anchor action tips above the chapter menu with an 8px gap and viewport bounds.

## 370

- Date: 2026-11-04
- Version: 0.99.10
- Summary: Show chapter action feedback in a temporary external tip and add menu icons.

## 369

- Date: 2026-11-04
- Version: 0.99.9
- Summary: Keep outline row actions visible and clickable by default.
- Notes: Remove conflicting hover visibility rules that left branch actions hidden.

## 368

- Date: 2026-11-04
- Version: 0.99.8
- Summary: Share the outline marker column between bullets and disclosure arrows.
- Notes: Move branch actions to the row end; preserve keyboard and touch access. Use 16px card padding and nesting.

## 367

- Date: 2026-11-04
- Version: 0.99.7
- Summary: Match the Device MCP dot grid with 1px radius dots, 22px spacing, and a fading mask.
- Notes: Replace scaled raster texture with CSS; adapt dot color for dark mode.

## 366

- Date: 2026-11-04
- Version: 0.99.6
- Summary: Double sidebar dot spacing and remove the header logo border.
- Notes: Increase the background tile from 12px to 24px in both themes.

## 365

- Date: 2026-11-03
- Version: 0.99.5
- Summary: Renames the upgrade card heading to Get Pro.
- Notes: Replaces Go Pro in initial rendering and membership refreshes. Preserves existing styling, purchase actions and the activated Polaris Pro heading.

## 364

- Date: 2026-11-03
- Version: 0.99.4
- Summary: Moves the Pro pearl gradient into a shared design token.
- Notes: Adds `--polaris-pro-pearl` to the shared tokens and content styles, and points the Pro entry CTA and pricing closing CTA at it instead of repeating the gradient. Keeps the Recap-style lavender-to-white-to-cream look unchanged. Adds tests for the token and its two uses.

## 363

- Date: 2026-11-03
- Version: 0.99.3
- Summary: Replaces the extension icon with the minimal Clay outline-star mark.
- Notes: Adds `public/icons/polaris-icon.svg` as the source: a Clay tile with an ivory star bullet, one heading bar and one indented sub-heading bar. Re-renders the 16, 32, 48, 96, 128, 512 and 1024 PNG icons from it, drawing 16 and 32 full-bleed for toolbar legibility. Drops the rainbow gradient border and colored list dots. Adds tests for the source colors and PNG dimensions.

## 362

- Date: 2026-11-03
- Version: 0.99.2
- Summary: Restores dotted Pro card texture and the original light-gradient CTA backgrounds.
- Notes: Adds the existing 7px dot texture to the closing card in both themes and restores lavender-to-white-to-warm-cream backgrounds for the Pro entry and closing CTA. Removes page-level dots from Settings and its subpages while keeping card-local texture. Preserves the Clay palette, typography, layout and purchase actions.

## 361

- Date: 2026-11-03
- Version: 0.99.1
- Summary: Unifies Polaris colors on the Clay terracotta scale and keeps the Lora wordmark for full brand names.
- Notes: Replaces the indigo accent and zinc neutrals in shared tokens and content styles with Clay accents and warm Paper/Ink neutrals, so the page navigator, settings panel and sidepanel share one palette. Removes duplicated color overrides from the sidepanel, maps hardcoded Pro and pricing colors to Clay tokens, drops the lavender CTA gradient, and fixes white plan-selector highlights in dark mode. Renders "Polaris Pro" as one Lora SemiBold Italic wordmark and sets the Pro card title in Lora. Separates secondary and tertiary text colors.

## 360

- Date: 2026-11-03
- Version: 0.99.0
- Summary: Adds local brand/UI typography and rounded, animated pricing plans.
- Notes: Uses Lora SemiBold Italic for Polaris wordmarks, Inter for app UI and Newsreader for pricing hero titles, plan names and the Pro edition label. Bundles Latin WOFF2 fonts with OFL licenses. Rounds Pro's outer card and inner content panel, animates the Free/Pro selector and card transitions, and respects reduced-motion preferences. Uses a gray selector with a white sliding highlight and a 44px trial strip; deadline and Free-transition disclosure appear below the hero.

## 359

- Date: 2026-11-03
- Version: 0.98.1
- Summary: Refines the trial banner to match the Polaris landing page navigation.
- Notes: Uses an inset neutral surface, 16px corners, fine outline and soft shadow inspired by the live landing header. Terracotta status and compact countdown chips preserve the product accent across light/dark themes and narrow sidebars.

## 358

- Date: 2026-11-03
- Version: 0.98.0
- Summary: Highlights the trial countdown in a terracotta banner below pricing navigation.
- Notes: Shows days, hours and minutes using the server clock offset, retains the exact deadline and automatic Free transition notice, and updates in place without resetting plan selection or focus. Expired/invalid countdowns are hidden; Free, Pro and license forms omit the banner. Adapts to narrow sidebars and both themes.

## 357

- 套餐选择：新增 Free / Pro 选择器；标语使用 Get long conversation like a pro.。

- Date: 2026-11-03
- Version: 0.97.0
- Summary: Adds reference-led pricing typography and fixes entry routing for unfinished orders.
- Notes: Centers a serif pricing headline, enlarges prices and adds a terracotta Pro banner, authoritative savings badge and pill actions. Settings always opens pricing; unfinished purchases reopen the existing Stripe checkout instead of automatically entering a confirmation/error screen. Explicit payment confirmation and paid activation retries remain available. Pricing uses the shared settings navigation and localized Choose your plan title.


## 356

- Date: 2026-11-03
- Version: 0.96.1
- Summary: Uses localized bug-fix copy when bundled release notes are missing.
- Notes: Replaces unavailable-note headings and messages with Improvements and fixes / 优化与修复 and Bug fixes and improvements. / 修复错误，提升体验。 Automatic notices, manual review and Settings share the same fallback; existing version matching and patch-notification behavior remain intact. Adds regression coverage for missing current/future notes, historical version labels and both notice languages.


## 355

- Date: 2026-11-03
- Version: 0.96.0
- Summary: Refines pricing hierarchy and adds a closing purchase card.
- Notes: Places plan actions before features, softens the trial notice, aligns comparison columns and refines FAQ disclosures. A Polaris star card after FAQs exposes Buy now with server-owned pricing; pending purchases, activation retries and Pro status share the existing guarded action flow.

## 354

- Date: 2026-11-03
- Version: 0.95.0
- Summary: Replaces the upgrade dialog with a responsive full-page Free/Pro comparison.
- Notes: Keeps Polaris colors and the settings Pro card; adds server-priced plan cards, feature comparison and FAQs. Payment progress, activation, redemption, recovery and platform selection share the page; device deactivation remains a confirmation dialog. Restores source scroll and keyboard focus, and preserves pending purchases when pricing is unavailable.

## 353

- Date: 2026-11-03
- Version: 0.94.1
- Summary: Scales Pro card typography to match the settings menu.
- Notes: Reduces the card title to 18px and the button label to 13px, both at weight 600. Preserves the star, card styling, 48px button target and existing membership/purchase actions.

## 352

- Date: 2026-11-03
- Version: 0.94.0
- Summary: Matches the sidebar background and card surfaces to the supplied Cloudflare reference.
- Notes: Samples a repeating dot tile from the reference, adds a neutral light/dark surface palette, uses outlined assistant cards and gray user bubbles, and gives Outline an opaque reading surface. Preserves existing navigation, content, terracotta active states and the Pro membership card.

## 351

- Date: 2026-11-03
- Version: 0.93.0
- Summary: Adds a terracotta Pro entry card to the settings home.
- Notes: Replaces the Pro menu row with a persistent card using Recap's dotted surface, pearl button and original rounded five-point star with reduced-motion support. Free and trial users can open the existing purchase window; pending orders open progress, while Pro displays membership status and opens license details. Prices remain server-owned. Includes localized labels and focus restoration.

## 350

- Date: 2026-11-03
- Version: 0.92.0
- Summary: Adds a Discord community entry to Feedback.
- Notes: Places a packaged Discord icon beside X and Xiaohongshu, opens the supplied invitation in a new tab, and includes Chinese and English accessible labels.

## 349

- Date: 2026-11-03
- Version: 0.91.1
- Summary: Matches the settings back button background to the settings entry.
- Notes: Reuses the settings entry's circular background and border tokens in both themes, preserving back navigation and layout.

## 348

- Date: 2026-11-02
- Version: 0.91.0
- Summary: Adds current Maker location to the scroll toolbar.
- Notes: The TOC toolbar locates and focuses the active Maker within the sidepanel, including off-screen virtual rows. Clears TOC search when locating, disables without an available target, and retains the Outline edge controls. Includes Chinese and English labels and reduced-motion handling. Local checks and build pass; live Dia WORK acceptance is not claimed.

## 347

- Date: 2026-10-30
- Version: 0.90.2
- Summary: Verifies Stripe sandbox fulfillment and fixes post-activation settings and expired price quotes.
- Notes: Completes a real sandbox Checkout, signed Webhook fulfillment, idempotent activation, cross-installation redemption, deactivation/reactivation and refund revocation against the test Worker/D1. Live redemption displays Pro in Dia WORK. Settings actions become usable immediately after activation; expired offers require refreshed server pricing and changed quotes cannot silently create higher-price orders. Transactional email is still unconfigured; no production payments or store releases are enabled.

## 346

- Date: 2026-10-30
- Version: 0.90.1
- Summary: Makes the test billing deployment compatible with the existing D1 schema.
- Notes: Namespaces billing tables without modifying legacy tables, adds a repeatable migration regression test, bounds request streams, pins project-local Wrangler and adds billing scripts. Reuses the verified test D1 and configures sandbox prices/Webhook. Trial and plan API smoke tests pass remotely; real Checkout acceptance still awaits the server-side Stripe test API key.

## 345

- Date: 2026-10-30
- Version: 0.90.0
- Summary: Connects Polaris Pro purchase and license flows to the extension.
- Notes: Adds the localized Pro and license settings page, onboarding handoff, bounded purchase polling, redeem/recovery/deactivation, local-only installation credentials and cached entitlement validation. Initialized Free installations use two replaceable platforms without long-conversation indexing. Cached access checks do not block page navigation on the network. The test Worker still requires deployment authentication and valid Stripe test configuration; live payment acceptance is not claimed.

## 344

- Date: 2026-10-30
- Version: 0.89.0
- Summary: Adds an isolated Polaris Pro test billing Worker and browser adapter.
- Notes: Implements server-owned trial pricing, test-only Stripe Checkout, signed fulfillment, per-installation licensing and an encrypted email outbox. Adds HTTP-level tests. Existing extension behavior is unchanged; remote deployment and Stripe sandbox acceptance remain pending authentication and configuration. Interactive design previews stay local.

## 343

- Date: 2026-10-30
- Version: 0.88.2
- Summary: Moves ChatGPT pick-a-chat guidance into the sidepanel.
- Notes: Publishes the awaiting-conversation state to the sidepanel and replaces its waiting skeleton with localized guidance in Table of Contents and Outline. Removes the floating host-page notice. Choosing a conversation restores reading, while settings and billing pages stay free of this guidance.

## 342

- Date: 2026-10-30
- Version: 0.88.1
- Summary: Hides the pick-a-chat notice on ChatGPT settings pages.
- Notes: Complete mode excludes /settings and its subroutes, including billing and account pages, from the awaiting-conversation notice. Entering settings removes an existing notice or reading cover; returning to the home page or a conversation preserves normal guidance and full reading.

## 341

- Date: 2026-10-28
- Version: 0.88.0
- Summary: Removes the search scope selector and uses full-conversation fuzzy search.
- Notes: Full-history search always covers message bodies. Matching follows the existing ordered-character fuzzy rules, ignoring whitespace, case and width differences, with original-text highlights and source navigation preserved.

## 340

- Date: 2026-10-28
- Version: 0.87.0
- Summary: Indexes user image attachments and preserves full reading across tab and conversation switches.
- Notes: Recognized user images retain ordered labels and navigation targets without loading image resources. The existing reading cover appears while waiting; refresh is offered only after a returned failure. Background tabs and BFCache retain the active index. Recent complete conversation snapshots are reused in bounded page memory; explicit retry and observed identity/workspace changes invalidate reuse. Live Dia acceptance remains pending.

## 339

- Date: 2026-10-28
- Version: 0.86.0
- Summary: Shows all indexed conversation groups directly without the earlier-groups summary.
- Notes: Full-history TOC snapshots no longer apply the recent-user-group display limit. Every indexed question and its image labels enters the existing virtual list in source order; explicit question folding still works. Adds packaged-entry regressions for original and shared chats with 179 question groups and 358 image labels, including a stored recent-group limit of one. Image tags require no resource downloads, and the existing large-list checks continue to bound mounted DOM.

## 338

- Date: 2026-10-28
- Version: 0.85.7
- Summary: Connects indexed shared-chat Image entries to ChatGPT's native virtual-list navigation.
- Notes: The real WORK page reproduced `locate_request: not-mounted`; the bridge unconditionally rejected shared reveal requests and the native navigator recognized only `/c/` routes. Shared routes now ask the existing host virtual list to mount the indexed message, then reuse DOM location and highlighting. They do not run the private history loader, fetch images, or wait for image rendering. Covers grouped image message IDs, native message/virtual handles, repeated-click cancellation, source changes and original-conversation navigation. Live acceptance of build 338 remains pending.

## 337

- Date: 2026-10-28
- Version: 0.85.6
- Summary: Reads shared chats when the logged-in route returns a reload instruction instead of conversation data.
- Notes: Live Dia WORK evidence identified HTTP 202 SingleFetchRedirect from the `.data` loader, HTML without a conversation snapshot, and the host's successful `/backend-api/share/<shareId>` request. The reader recognizes that exact reload protocol and uses the existing page session for the share API. Validates the share ID and full branch, stops on access or identity failures, and discards late responses after source changes. Adds fixed response-stage diagnostics and a 10,000-message mixed-image integration check for virtual mounts, scrolling, collapse/reopen, cache, search, copy and source navigation with zero image requests. Live acceptance of this build remains pending.

## 336

- Date: 2026-10-28
- Version: 0.85.5
- Summary: Uses a dedicated shared-conversation server reader for the route's raw data response.
- Notes: Requests the verified share `.data` loader route and decodes its serialized table directly, keeping HTML as a bounded compatibility fallback. Validates share identity and complete branches, cancels old-source responses, and does not use the authenticated private history loader. Removes the unaccepted React-internal model reader and hydration polling from build 335. The captured live loader response reproduces unsupported-format in the old decoder and now yields 384 public messages and 110 image labels. Live Dia acceptance remains separate.

## 335

- Date: 2026-10-28
- Version: 0.85.4
- Summary: Reuses the active shared-chat route's complete server model instead of depending on refetched HTML.
- Notes: Reads the validated conversationData/serverResponse.data used by the host route, including after inline loader scripts are removed. Requires matching route and payload IDs and a unique snapshot; normalizes copied nodes without mutating host state. An unsupported refetch can wait up to 12 seconds for hydration, with source changes and disabling cancelling the timer. A fresh server-model replay retains 384 visible messages and 110 image labels with zero extra requests. Browser acceptance remains separate.

## 334

- Date: 2026-10-28
- Version: 0.85.3
- Summary: Falls back to the current page's complete server snapshot when a shared-chat refetch returns an unsupported format.
- Notes: Decodes the existing loader stream without relying on mounted messages or downloading images. Requires the exact share ID and a complete active branch, preventing stale SPA routes from supplying another conversation. Adds a bridge-to-index/cover regression for recovery from an unreadable refetch. The fresh public sample retains 384 visible messages and 110 image labels; live Dia acceptance remains separate.

## 333

- Date: 2026-10-28
- Version: 0.85.2
- Summary: Records safe full-conversation read failure codes in downloadable diagnostics.
- Notes: Covers bridge loading, HTTP failures, and invalid server snapshots. Includes elapsed time and message count, redacts unknown details, and ignores duplicate and stale-source failures. This build adds evidence collection for the unresolved live shared-conversation failure; it does not claim browser acceptance.

## 332

- Date: 2026-10-27
- Version: 0.85.1
- Summary: Fixes missing Image labels in shared chats when Follow ChatGPT mode is selected.
- Notes: Adds already displayed AI images to DOM-based directories, including pure image turns without legacy author wrappers or Markdown. Keeps multiple labels in message order, excludes user attachments, avatars, and hidden duplicates, and adds no image downloads. Complete mode continues to read unmounted images from the server. Covers the packaged content entrypoint so the regression cannot hide behind index-only tests.

## 331

- Date: 2026-10-27
- Version: 0.85.0
- Summary: Shows Image labels for every indexed AI image without rendering or downloading previews.
- Notes: Preserves complete original/shared conversation image metadata, mixed-content order, search/copy descriptions, cache restore, and source-message navigation. Removes image resolution, sampling, quality/quantity settings, and image download authentication. Keeps 10,000 image entries virtualized as text labels. Fixes Gemini initialization when body disappears during asynchronous configuration loading by observing the stable document root.

## 330

- Date: 2026-10-27
- Version: 0.84.2
- Summary: Restores AI image replies in the full-history TOC with lazy previews and original-image links.
- Notes: Includes pure image-tool replies and inline Markdown images in TOC order, preserves descriptors through grouping and snapshots, and uses the existing image queue for previews. Resolves sandbox images through message-bound normal/shared endpoints without mixing identical paths across replies. The supplied server sample produces 110 TOC images: 103 attachment parts and 7 Markdown images. Covers 10,000 TOC images, collapse/reopen, and late responses after source changes.

## 329

- Date: 2026-10-27
- Version: 0.84.1
- Summary: Uses neutral gray backgrounds for Outline collapse controls and image placeholders.
- Notes: Replaces the accent-tinted collapse hover and image loading/error backgrounds with the existing subtle background token, including its dark-theme counterpart.

## 328

- Date: 2026-10-27
- Version: 0.84.0
- Summary: Reads complete shared-conversation history, including AI image messages, from the server.
- Notes: Decodes the share response's serialized loader snapshot without executing scripts or relying on mounted DOM. Restores the active message branch, filters hidden/tool text, and supplies the shared-conversation context when resolving original images. Keeps anonymous shares in memory without guessing an account scope for persistent storage. The supplied sample preserves all 103 visible AI image parts in its selected branch.

## 327

- Date: 2026-10-27
- Version: 0.83.1
- Summary: Shows floating scroll controls only alongside populated TOC and Outline lists.
- Notes: Hides controls on settings pages, empty lists, and other non-list states. Tracks actual rendered rows, including virtual TOC lists and Outline search results, and restores the group when rows reappear.

## 326

- Date: 2026-10-27
- Version: 0.83.0
- Summary: Reads AI reply images in the full-conversation Reading view.
- Notes: Preserves Markdown and attachment images, including visible image-tool results, in reply order. Resolves original URLs near the viewport with four concurrent requests, retains retryable image placeholders, and opens originals in a new tab. Keeps image descriptors in versioned snapshots while excluding generated URLs, credentials, hidden messages, and tool logs. Covers cache restore, source changes, URL refresh, and 10,000 virtual image rows.

## 325

- Date: 2026-10-27
- Version: 0.82.1
- Summary: Hides the floating scroll controls until a conversation is read.
- Notes: Hides the group on unsupported pages, while waiting for a conversation, during loading, and after reading fails. Restores it when conversation content is ready and removes the reserved bottom space while hidden.

## 324

- Date: 2026-10-27
- Version: 0.82.0
- Summary: Adds centered floating buttons to scroll to the top and bottom of the sidepanel.
- Notes: Disables each button at its corresponding edge and both when no scrolling is needed. Keeps states in sync with scrolling, content changes, and viewport resizing. Includes light/dark styling, localized accessible labels, reduced-motion support, and space below content for the floating controls.

## 323

- Date: 2026-10-27
- Version: 0.81.8
- Summary: Adds a source-page refresh action to the sidepanel full-read failure state.
- Notes: Shows the button only for a stalled ChatGPT conversation with complete mode enabled. The background rechecks the saved preference, source tab, and conversation route before reloading without a content-script dependency. Disables duplicate clicks, allows retry after browser failure, and removes the action during normal reading or after disabling complete mode. Covers both locales and themes, source changes, disabled mode, and reload failure.

## 322

- Date: 2026-10-27
- Version: 0.81.7
- Summary: Removes the floating unread-conversation refresh notice.
- Notes: Empty or failed reads report their stalled state to the Polaris sidepanel without placing a narrow notice over ChatGPT's navigation. Removes the floating refresh button and clears the home-page notice when a conversation opens. Covers timeout, failure, recovery, and both themes.

## 321

- Date: 2026-10-27
- Version: 0.81.6
- Summary: Avoids restarting full-conversation loading for complete native refetches.
- Notes: Deduplicates unchanged full snapshots and reconciles changed complete responses atomically without reopening the cover or preparing the native list again. Partial responses, completed edits/streams, and workspace changes retain the existing full-read and identity checks. Integration coverage reproduces three cover reopenings before the fix and none afterward.

## 320

- Date: 2026-10-27
- Version: 0.81.5
- Summary: Shows the reply highlight after scrolling settles and keeps it below the header.
- Notes: Waits for 150 ms of stable reply bounds and scroll inactivity, including long replies whose clipped bounds stay unchanged. Clips the tint to the conversation scrollport below the header, hides it during renewed scrolling, and preserves the whole-reply Outline colors, hold, fade, and reduced-motion behavior. Tests cover both themes, nested scrolling, remounting, cancellation, timeout, and the packaged sidepanel/Maker paths.

## 319

- Date: 2026-10-27
- Version: 0.81.4
- Summary: Resolves modern ChatGPT reply ids and highlights every reply segment.
- Notes: Uses ChatGPT's message-id list before full-text fallback, so tool activity and split Markdown roots do not prevent indexed jumps. Tints the enclosing reply while keeping heading/table scroll anchors precise. Covers ambiguous ids, both themes, the sidepanel command, and remounted reply containers.

## 318

- Date: 2026-10-27
- Version: 0.81.3
- Summary: Highlights the entire assistant reply after a Maker jump.
- Notes: Keeps heading and table scroll anchors precise while resolving the highlight to the enclosing assistant reply, including multiple Markdown segments. Reuses the Outline colors and resolves the reply again after remounting. Packaged-content coverage checks reply bounds and excludes adjacent turns in both themes and the indexed sidepanel path.

## 317

- Date: 2026-10-26
- Version: 0.81.2
- Summary: Follows Maker destinations with a live highlight overlay.
- Notes: Paints the Outline accent as soon as the destination enters the viewport, tracks its bounds every 50 ms, resolves remounted nodes, and measures descendants of boxless wrappers. Uses timer-driven cleanup independent of page animation frames. Covers the indexed sidepanel command path, both themes, reduced motion, cancellation, and moving targets.

## 316

- Date: 2026-10-26
- Version: 0.81.1
- Summary: Fixes Maker location and highlighting for ChatGPT answers with hidden memory citations.
- Notes: Ignores the unrendered memcite token when comparing indexed anchors with mounted text, including anchors restored from older caches. Preserves exact message matching and the existing Outline highlight colors. Adds regression coverage for id-less hashed Markdown containers and cached anchors.

## 315

- Date: 2026-10-26
- Version: 0.81.0
- Summary: Highlights on-page Maker destinations with the existing Outline accent.
- Notes: Routes heading jumps through the shared located-source tint, preserving smooth on-page scrolling and the existing light/dark terracotta frame, faint fill, one-second hold, fade, and reduced-motion behavior. Repeated jumps clear the previous tint, detached targets are resolved again while settling, and content disposal cancels pending highlights. Removes the duplicate sidepanel heading call and adds packaged-content coverage for both themes and cleanup.

## 314

- Date: 2026-10-26
- Version: 0.80.0
- Summary: Reuses ChatGPT's native full-history load and caches parsed public conversation records locally.
- Notes: Starts native preparation and account-scoped cache restoration together, reconciles only changed messages, and falls back to cursor paging for unsupported host snapshots. Adds gzip snapshots in extension-owned IndexedDB with a 100 MiB LRU limit, cross-tab write leases, a Preferences clearing action, and redacted per-stage reading timings. The loading cover still waits for both current data and native conversation readiness. Updates privacy disclosures; AI summaries remain out of scope.

## 313

- Date: 2026-10-26
- Version: 0.79.0
- Summary: Releases one-click complete reading and located-source highlights as a feature version.
- Notes: Promotes builds 311 and 312 to a minor release: clicking a chat starts complete reading without a refresh, Makers appear with the finished loading cover, Outline drops stray Full text chapters, sidepanel jumps briefly tint the located source in the terracotta accent, and off-screen Makers scroll smoothly into place. The located-source highlight is a rounded 2 px terracotta frame with a faint fill, drawn as a fixed overlay above the source, clipped to the viewport, so ChatGPT bubble and wrapper backgrounds cannot hide it; it waits on 32 ms timers rather than animation frames (Dia pauses page frames while its side panel has focus) until the target is on screen and still, finds the target again when ChatGPT's virtual list remounts it during the scroll, and records each outcome (shown, lost, offscreen) as a `locate_flash` diagnostic event; each sidepanel jump also records a `locate_request` event with its path and result, and `outcome` is now an allowed diagnostic field. The highlight now holds for about 1 s before fading. TOC jumps to off-screen targets no longer hang until the 20 s native-load timeout: once the native list reveals the message, the jump waits at most 1.2 s for the heading and otherwise locates and highlights the whole message, and the host's `scrollToKey` is bounded to 2 s. The loading cover now appears only once the first message is read. If an open chat yields no message within 6 s, or reading fails with none, no cover is shown: a non-modal card asks the user to refresh the page (with a Refresh page button), the sidepanel shows the same hint, and the composer stays usable. Sidepanel TOC and Outline jumps now land instantly, like the reference navigator: the native reveal skips its approach animation for these jumps and the target scrolls with `instant` behavior, so the highlight appears right away; on-page Maker list jumps keep smooth scrolling. Adds the matching in-panel release notes.

## 312

- Date: 2026-10-26
- Version: 0.78.4
- Summary: Smoothly scrolls toward off-screen Makers before aligning their original ChatGPT message.
- Notes: Uses the native virtual list's geometry to animate the conversation before requesting exact turn alignment, follows row height corrections, and respects reduced motion. A new selection cancels the previous reveal, including when the new Maker is already mounted; manual scrolling interrupts silently. Normal navigation still stays in Table of Contents without progress notices.

## 311

- Date: 2026-10-26
- Version: 0.78.3
- Summary: Starts complete ChatGPT reading as soon as a chat is clicked, keeps Makers in step with the loading cover, removes stray Full text chapters, and flashes located sources.
- Notes: Complete mode now loads and arms the page bridge on pages without a conversation. While armed, it records ChatGPT's own conversation responses and request headers, which ChatGPT fetches before changing the URL. When the route reaches the chat, the cover appears and a complete native response is reused without another request; otherwise the bridge requests the chat with the captured headers. Stopping between chats keeps the bridge armed; disabling complete mode disarms it and restores fetch. At most three native responses stay in page memory. While the cover shows, the on-page Maker list is hidden and the sidepanel shows its reading skeleton; both appear when the cover finishes or is dismissed. Indexed Outline places each answer inside its user chapter, as DOM chapters do, so answers no longer appear as untitled Full text chapters; only an answer without a user message keeps one. TOC and Outline jumps from the sidepanel tint the located source in the terracotta accent for about 1 s once its scroll settles, then fade it; reduced motion skips the fade, and a new jump replaces the previous tint. Live ChatGPT acceptance is pending.

## 310

- Date: 2026-10-24
- Version: 0.78.2
- Summary: Redesigns the ChatGPT complete-conversation loading cover with Polaris styling and guides users to pick a chat when none is open.
- Notes: Shows Read messages (with the real count) and Prepare the conversation as separate steps that map to index and native-list phases; a failed step turns red and offers Try again. Adopts the sidepanel's warm neutrals and terracotta accent over a soft top glow, with no decorative shapes, and removes the 1.4 MB backdrop image. With complete mode on and no conversation open, a dismissible card next to ChatGPT's chat list points left and asks the user to click a chat to start reading, or to open the sidebar first when it is collapsed; the composer stays usable. Light and dark themes checked in a standalone preview; live ChatGPT acceptance is pending.

## 309

- Date: 2026-10-24
- Version: 0.78.1
- Summary: Keeps indexed Maker navigation silent during normal jumps.
- Notes: Removes the bottom finding-message notice during pending navigation, retains failure explanations, and clears the previous failure notice when another jump begins. Covers pending, successful, failed, and retried navigation in the sidepanel integration test.

## 308

- Date: 2026-10-23
- Version: 0.78.0
- Summary: Adds a conversation loading cover and native virtual-list navigation for complete ChatGPT history.
- Notes: Displays the real title and fetched message count, waits for native history and list preparation, and offers retry or partial reading without clearing drafts. Reveals off-screen targets through the host message list before resolving DOM anchors. Corrects older-page requests to the messages endpoint. Real-page validation of the final adapter remains pending while the test Mac is locked.

## 307

- Date: 2026-10-23
- Version: 0.77.1
- Summary: Keeps Table of Contents and full-text result navigation in the native conversation.
- Notes: Removes automatic Outline fallback and its unused reveal plumbing. Preserves full-data indexing, lazy Outline reading, complete background responses, and stale-source guards. Unmounted native sources remain an explicit limitation pending native-list integration.

## 306

- Date: 2026-10-23
- Version: 0.77.0
- Summary: Opens indexed ChatGPT source content in the Polaris reader when native navigation is unavailable.
- Notes: Reuses already-read message data and the existing virtualized Outline reader, reveals exact headings or blocks, and preserves native jumps when possible. Cancels stale navigation on source changes. Background forwarding now retains full search results, lazy chapter contents, and failure reasons.

## 305

- Date: 2026-10-23
- Version: 0.76.2
- Summary: Fixes indexed ChatGPT table anchors and message matching without exposed message IDs.
- Notes: Matches table headers against whole tables and compares canonical visible message text without synthetic table separators or controls. Location failures now distinguish missing messages, missing sections and ambiguous targets.

## 304

- Date: 2026-10-23
- Version: 0.76.1
- Summary: Fixes a late ChatGPT bridge load callback reading a cleared script.
- Notes: Bridge callbacks retain their own script element and ignore disposed controllers or replaced scripts. Regression tests cover late load after disposal and stale load/error events after retry.

## 303

- Date: 2026-10-23
- Version: 0.76.0
- Summary: Adds opt-in complete ChatGPT conversation indexing and full-text search.
- Notes: Uses the selected conversation branch, cursor pagination and an in-memory index independent of mounted DOM. Adds two indexing mode cards with the real conversation title, bounded virtual lists, lazy outline content and native-only source location.

## 302

- Date: 2026-10-22
- Version: 0.75.1
- Summary: Renames the main content areas to Table of Contents and Outline.
- Notes: Uses 目录 and 大纲 in Chinese. Synchronizes sidepanel tabs, onboarding demos and copy, accessibility labels, and README terminology through the existing translations.

## 301

- Date: 2026-10-22
- Version: 0.75.0
- Summary: Returns platform shortcuts to existing conversation tabs and marks the last-used platform.
- Notes: Prefers matching tabs in the current window, focuses another window when needed, and creates a tab only when the platform is not open. Covers supported alternate domains. Remembers the last platform locally from shortcuts and source-page snapshots, and shows a persistent Last used text badge at the top-right of its shortcut, with a shorter label in compact onboarding icons.

## 300

- Date: 2026-10-21
- Version: 0.74.3
- Summary: Updates the Firefox add-on ID to polaris@polaris-ai.work.
- Notes: Replaces polaris@hos.dev in the Firefox Gecko manifest and regenerates the Firefox extension and AMO source archives.

## 299

- Date: 2026-10-19
- Version: 0.74.2
- Summary: Centers the onboarding close icon inside a circular button.
- Notes: Replaces the baseline-aligned text cross with a symmetric SVG and centers it in a fixed 28px circle with no default button padding.

## 298

- Date: 2026-10-19
- Version: 0.74.1
- Summary: Prevents previous onboarding demos from restarting after a step change.
- Notes: Removes each stopped demo's pointer listeners and cancels all pending click, typing and loop timers on pause, step changes and dismissal. Clears transient hover and press states, respects an already-hovered figure, scopes the demo press style, and shares the cursor travel duration between JavaScript and CSS. Adds deterministic regression coverage for step switching, hover resume and cancelled effects.

## 297

- Date: 2026-10-19
- Version: 0.74.0
- Summary: Adds a seven-step sidepanel onboarding with animated demos and clickable platform links in the empty state.
- Notes: New and upgrading users see the guide once (`polaris-onboarding-version`), and closing it also marks the current What's New as read, so only one dialog appears. Each card loops a cursor demo of hover, focus, click and the result; the demo pauses on pointer hover and shows the end state under reduced motion. Help and diagnostics can reopen the guide. Empty-state platform icons no longer overlap and open each site in a new tab. Platform display data moves to `src/supported-platforms.js`.

## 296

- Date: 2026-10-17
- Version: 0.73.4
- Summary: Adds Firefox and Edge packaging and opens the Polaris sidebar in Firefox.
- Notes: Adds `build:firefox`, `build:edge`, `zip`, `zip:firefox` and `zip:edge`; only the Chrome build still goes to `dist/`, other browsers use `.output/<browser>-mv3/`. The Firefox manifest uses `sidebar_action`, drops `sidePanel` and `minimum_chrome_version`, and declares gecko id `polaris@hos.dev` with Firefox 140 minimum. Without the Side Panel API the toolbar action toggles the sidebar. Firefox zips include an AMO sources archive. The Edge build is identical to `dist/`.

## 295

- Date: 2026-10-17
- Version: 0.73.3
- Summary: Completes the WXT migration with standard entrypoints, public assets, and a single supported-site list.
- Notes: Moves icons and the route bridge into `public/`, removes the manual asset-copy hook, and derives content matches, host permissions, and resource matches from `src/supported-sites.js`. Turns the sidepanel into a directory entrypoint that calls `initializeSidepanel()`, replaces the `PolarisI18n` global with `createI18n()`, renames the JSX-free settings panel to `.js`, and makes `pnpm check` discover scripts automatically. The built manifest is unchanged apart from the version.

## 294

- Date: 2026-10-16
- Version: 0.73.2
- Summary: Smoothly scrolls search selections into view with a Tailwind color transition.
- Notes: Uses native smooth scrolling and a 300ms target highlight transition. Respects reduced motion and retains the sticky-header offset. Integrates Tailwind through Vite without Preflight.

## 293

- Date: 2026-10-16
- Version: 0.73.1
- Summary: Preserves search result clicks during streaming updates and uses thin selection borders.
- Notes: Reuses unchanged headers so snapshot refreshes cannot detach a pressed result. Marks the located Maker with a thin border and verifies exact placement below the sticky header.

## 292

- Date: 2026-10-16
- Version: 0.73.0
- Summary: Adds dropdown search results that locate Makers in the full navigation list.
- Notes: Keeps the full list visible while searching; selecting a result clears the query, scrolls to and focuses the exact Maker without toggling groups. Supports keyboard selection, Escape dismissal, and empty results.

## 291

- Date: 2026-10-14
- Version: 0.72.7
- Summary: Restores Grok and Diandian user prompts as chapter titles.
- Notes: Includes both platforms in user chapter grouping, supports Grok message roles without a main wrapper, and prefers Diandian's dedicated AI Markdown body over mixed conversation wrappers. Rejects user-owned and mixed fallback containers so pending prompts are not mistaken for answers. Preserves repeated prompts, nested chapters, legacy layouts, supported Diandian domains, source keys, and Full text for orphan replies. Adds behavioral regression coverage through production extraction and grouping.

## 290

- Date: 2026-10-14
- Version: 0.72.6
- Summary: Prevents duplicated Gemini user prompt text.
- Notes: Reads query text lines and the query body before the outer query-content container, which also contains an accessibility copy of the prompt. Applies to both Navigation and Chapters, preserves intentional repeated lines and separate identical prompts, and adds regression coverage for accessibility headings and prompts without line wrappers.

## 289

- Date: 2026-10-14
- Version: 0.72.5
- Summary: Restores Gemini user prompts as chapter titles.
- Notes: Includes Gemini user markers in the sidepanel chapter tree so answer introductions, headings, and bodies stay under their prompt. Preserves repeated prompts, multiline query text, pending turns, source navigation keys, and Full text for replies without a mounted user source. Adds behavioral regression coverage through the production extraction and grouping functions, and makes the WXT site-match assertion independent of pattern ordering.

## 288

- Date: 2026-10-14
- Version: 0.72.4
- Summary: Restores Xiaohongshu's red background in Feedback.
- Notes: Uses the red brand color for the Xiaohongshu circle while preserving its white wordmark, 32px size, alignment, and 44px click target. The X circle remains black.

## 287

- Date: 2026-10-14
- Version: 0.72.3
- Summary: Aligns Feedback social icons inside matching black circular backgrounds.
- Notes: Uses 32px black circles with white brand marks, reduces the X mark to 16px, and centers the Xiaohongshu wordmark for balanced visual weight. Keeps the 44px click targets and GitHub/email text entries.

## 286

- Date: 2026-10-14
- Version: 0.72.2
- Summary: Restores text entries for GitHub Issues and developer email in Feedback.
- Notes: Keeps the original two-row text group, with only X and Xiaohongshu shown as horizontal icon shortcuts below it. Preserves all destinations, hover hints, keyboard focus, and accessible labels, and removes unused GitHub and mail icon assets.

## 285

- Date: 2026-10-14
- Version: 0.72.1
- Summary: Replaces Feedback cards with a horizontal row of icon shortcuts.
- Notes: Shows GitHub, email, X, and Xiaohongshu in one row without card backgrounds or borders. Keeps all destinations, accessible labels, hover hints, visible keyboard focus, and 44px click targets. Bundles the GitHub and mail SVGs locally.

## 284

- Date: 2026-10-14
- Version: 0.72.0
- Summary: Adds personal X and Xiaohongshu profile entries to Feedback.
- Notes: Keeps GitHub Issues and developer email, and adds a separate profile group using locally bundled Simple Icons brand SVGs. Links open the existing X profile and the confirmed 杰_弗里 Xiaohongshu profile in new tabs; X adapts to the theme and Xiaohongshu uses its red brand color. Includes English and Chinese labels and update notes.

## 283

- Date: 2026-10-14
- Version: 0.71.3
- Summary: Replaces Preferences and What's New icons with Lucide icons found through Iconify MCP.
- Notes: Uses sliders-horizontal for preferences and sparkles for new features, preserving the 20px terracotta line style. Bundles the SVG paths and Lucide license with the extension.

## 282

- Date: 2026-10-14
- Version: 0.71.2
- Summary: Refines About typography, developer credit, and acknowledgements.
- Notes: Removes the secondary product paragraph, aligns the product headline with the section heading size, adds an accessible red heart to the localized developer credit, and updates the English and Chinese thanks copy with the supplied contributor names.

## 281

- Date: 2026-10-14
- Version: 0.71.1
- Summary: Moves search clearing into the input as an icon button.
- Notes: Shows an accessible clear icon when a query is present, preserves focus after clearing both navigation and chapter searches, and removes the separate empty-result text button.

## 280

- Date: 2026-10-14
- Version: 0.71.0
- Summary: Migrates the extension build and development workflow to WXT.
- Notes: Replaces CRXJS with explicit WXT entrypoints, isolates development output and ignores production artifacts during development, preserves the production dist package and static resource URLs, and cleans up content-script resources during reload. Guards pending image and clipboard completions from updating new instances. Updates CI package validation and records `0.71.0(280)`.

## 279

- Date: 2026-10-14
- Version: 0.70.0
- Summary: Organizes Settings into six icon cards and five dedicated pages.
- Notes: Adds hierarchical Back and Escape navigation with reading-position and focus restoration. Keeps preference controls mounted during snapshot updates. Adds four bundled diagnostic illustrations, manual attachment instructions, dedicated feedback and current-version notes, a centered 40px app identity, About introduction and credits, all 11 platform icons, and a direct Privacy Policy link on the Settings menu. Preserves automatic feature-update notices. Updated the current version to `0.70.0(279)`.

## 278

- Date: 2026-10-14
- Version: 0.69.1
- Summary: Uses the same conversation empty state in Navigation and Chapters.
- Notes: Shows the shared five-row skeleton in Chapters while a supported conversation is unavailable or loading, and the supported-platform guidance on unsupported pages. Preserves the distinct no-chapters message after a real conversation is read. Updated the current version to `0.69.1(278)`.

## 277

- Date: 2026-10-14
- Version: 0.68.2
- Summary: Shows a lightweight navigation skeleton while a supported conversation is being read.
- Notes: Replaces the premature no-conversation state on supported platforms with a status line and five placeholder rows. Keeps the skeleton stable during retries, switches to real Makers when data arrives, and uses a static waiting state on new-chat routes. Refreshes unsupported-page guidance, preserves existing empty-Maker behavior, supports both themes, and respects reduced motion. Updated the current version to `0.68.2(277)`.

## 276

- Date: 2026-10-14
- Version: 0.68.1
- Summary: Clarifies folded navigation groups with lightweight section headings.
- Notes: Removes group-card backgrounds and borders, adds a leading disclosure arrow, reduces heading type size, and uses the full title within the available width. Replaces the visible remainder count with a localized more capsule. Preserves whole-row expand/collapse behavior and exposes its state to assistive technology. Updated the current version to `0.68.1(276)`.

## 275

- Date: 2026-10-13
- Version: 0.68.0
- Summary: Uses the browser sidepanel exclusively and restores in-panel update notes.
- Notes: Removes the standalone page, popup creation and recovery, and standalone chapter UI. Clears legacy window IDs while retaining preferences and source tracking. Requires Chrome 114 or a browser with the Side Panel API. Feature upgrades show localized update notes when the panel opens; dismissal is persisted and Settings can reopen the notes. The content script no longer automatically opens or records page update notices. Updated the current version to `0.68.0(275)`.

## 274

- Date: 2026-10-13
- Version: 0.67.7
- Summary: Aligns local project branding and repository links with Polaris: AI Chat Navigator.
- Notes: Updates the extension name, package name, page titles, navigation labels, documentation, privacy policy, copyright label, and diagnostic console prefix. Feedback, release-note, and privacy links use the renamed Polaris-AI-Chat-Navigator repository. Keeps the existing route-event and preference identifiers compatible. Updated the current version to `0.67.7(274)`.

## 273

- Date: 2026-10-13
- Version: 0.67.6
- Summary: Removes obsolete page-only display settings from the Polaris window.
- Notes: Removes Maximum markers and Tooltip width from both sidepanel and standalone settings, while retaining the active User group limit and Fold threshold controls. Preserves stored preferences and synchronizes the README settings list. Updated the current version to `0.67.6(273)`.

## 272

- Date: 2026-10-13
- Version: 0.67.5
- Summary: Restores Qwen user prompts as chapter roots instead of Full text placeholders.
- Notes: Includes recognized Qwen user messages in chapter extraction, keeping answer introductions and headings under their source prompt. Preserves repeated and unanswered prompts, multiple answer bodies, and Full text for orphan replies. Updated the current version to `0.67.5(272)`.

## 271

- Date: 2026-10-13
- Version: 0.67.4
- Summary: Restores DeepSeek user prompts as chapter roots instead of Full text placeholders.
- Notes: Passes mounted user messages and explicit reply ownership from the DeepSeek conversation scan to chapter extraction. Keeps answer introductions and headings under their source prompt, preserves repeated and unanswered prompts, and leaves replies across virtual-list gaps ungrouped. Updated the current version to `0.67.4(271)`.

## 270

- Date: 2026-10-13
- Version: 0.67.3
- Summary: Restores Doubao user prompts as sidepanel chapter roots.
- Notes: Passes recognized Doubao user messages into the chapter tree instead of dropping them at the ChatGPT-only gate. Groups answer introductions and headings under their source prompt, keeps repeated prompts and unanswered turns separate, and preserves Full text for orphan replies. Updated the current version to `0.67.3(270)`.

## 269

- Date: 2026-10-13
- Version: 0.67.2
- Summary: Aligns AI Maker card width with the search text field.
- Notes: Removes the 88% width constraint so AI Maker cards use the full available navigation width and resize with the sidepanel or standalone window. Updated the current version to `0.67.2(269)`.

## 268

- Date: 2026-10-13
- Version: 0.67.1
- Summary: Restores ChatGPT user messages as sidepanel chapter roots instead of Full text placeholders.
- Notes: Recognizes current ChatGPT user bubbles without legacy role or conversation-turn attributes. Groups answer introductions, headings, and successive answer bodies under their source prompt, preserves repeated prompts, and keeps unowned answer content available. Supports locating user sources and preserves content-command acknowledgements to avoid false source-location failures. Updated the current version to `0.67.1(268)`.

## 267

- Date: 2026-10-09
- Version: 0.67.0
- Summary: Adds a lightweight content fade between sidepanel Navigation and Chapters.
- Notes: Waits for chapter data before switching, keeps navigation and chapter reading positions, respects reduced-motion preferences, and leaves standalone interactions unchanged. Updated the current version to `0.67.0(267)`.

## 266

- Date: 2026-10-09
- Version: 0.66.3
- Summary: Fits chapter tables within the available sidepanel reading width.
- Notes: Reduces the minimum table column width from 96px to 64px so nested three-column tables wrap within their content region. Keeps horizontal scrolling inside wide tables and preserves standalone styling. Updated the current version to `0.66.3(266)`.

## 265

- Date: 2026-10-09
- Version: 0.66.2
- Summary: Matches the visible size of chapter disclosure triangles and bullets.
- Notes: Uses the same 6px marker size for both shapes while retaining the 24px by 28px disclosure target and state-aware tooltips. Updated the current version to `0.66.2(265)`.

## 264

- Date: 2026-10-09
- Version: 0.66.1
- Summary: Enlarges and aligns sidepanel chapter disclosure controls.
- Notes: Centers a 16px triangle icon with each bullet, increases the control width to 24px, and adds state-aware Expand/Collapse tooltips. Updated the current version to `0.66.1(264)`.

## 263

- Date: 2026-10-09
- Version: 0.66.0
- Summary: Rebuilds sidepanel Chapter View as an expandable reading outline with bullet menus.
- Notes: Adds subtree focus and breadcrumb return, explicit source location, source-range content ownership, copy without duplicate descendants, scoped search, and per-conversation session reading state. The standalone chapter view keeps its existing layout. Updated the current version to `0.66.0(263)`.

## 262

- Date: 2026-10-09
- Version: 0.65.0
- Summary: Adds DeepSeek final-answer navigation and Chapter View.
- Notes: Reads mounted virtual-list message DOM, groups final answers only across consecutive known items, excludes thinking content and controls, and reuses image previews, search, chapters, source jumps, and inner-scroll tracking. Updated the current version to `0.65.0(262)`.

## 261

- Date: 2026-10-08
- Version: 0.64.0
- Summary: Adds Manus conversation navigation and Chapter View.
- Notes: Scoped Manus message scanning groups every mounted AI reply with the user in the same turn, excludes non-message cards, and reuses heading, list, table, image-preview, search, and chapter behavior. Inner SimpleBar scrolling updates the existing active Maker state. Updated the current version to `0.64.0(261)`.

## 260

- Date: 2026-10-08
- Version: 0.63.0
- Summary: Jumps to a chapter's source conversation when its directory entry is selected.
- Notes: Selecting a chapter now updates the reading view and navigates the original conversation to the matching DOM node, bringing that window forward. The separate source-jump button was removed. Updated the current version to `0.63.0(260)`.

## 259

- Date: 2026-10-01
- Version: 0.62.0
- Summary: Restores user Maker image thumbnails across every supported AI platform.
- Notes: Claude, Grok, Doubao, Kimi, Qwen, Yuanbao, and Xiaohongshu now scan images inside the verified user-message container, joining the existing ChatGPT and Gemini support. Avatar regions, unrelated messages, unsafe URLs, and empty image sources remain excluded. Updated the current version to `0.62.0(259)`.

## 258

- Date: 2026-10-01
- Version: 0.61.7
- Summary: Prevents empty Gemini image sources from creating a false thumbnail column.
- Notes: Empty or whitespace-only image source attributes are now rejected before URL resolution, so they cannot resolve to the current Gemini page URL and insert a 36px thumbnail slot when a user Maker is toggled. Updated the current version to `0.61.7(258)`.

## 257

- Date: 2026-10-01
- Version: 0.61.6
- Summary: Removes Dia's native press inset from Gemini user Maker cards.
- Notes: User Maker cards now use a keyboard-accessible neutral container instead of a native button, so pointer presses cannot apply browser-owned text inset while Enter and Space activation remain available. Updated the current version to `0.61.6(257)`.

## 256

- Date: 2026-10-01
- Version: 0.61.5
- Summary: Keeps the Gemini user Maker text geometry stable when toggling its group.
- Notes: Side Panel user-group toggles now update the collapsed state and publish one window snapshot without rebuilding the content-script Maker interface. Updated the current version to `0.61.5(256)`.

## 255

- Date: 2026-10-01
- Version: 0.61.4
- Summary: Prevents native button press feedback from shrinking Gemini user Maker text.
- Notes: Disabled the browser-native button appearance on Maker cards while preserving the custom hover, focus, active-color, and chevron states. Updated the current version to `0.61.4(255)`.

## 254

- Date: 2026-10-01
- Version: 0.61.3
- Summary: Keeps Gemini user Maker text stationary during expand and collapse.
- Notes: Removed the press transform and transform transition from Maker cards while retaining the chevron rotation. User-message text now stays fixed throughout the click animation. Updated the current version to `0.61.3(254)`.

## 253

- Date: 2026-10-01
- Version: 0.61.2
- Summary: Keeps Gemini user Maker text stable after navigation clicks.
- Notes: Maker jumps now scroll directly to the source heading without rewriting the host page URL. This prevents Polaris's route bridge from treating its own jump as a Gemini conversation change, so the Side Panel no longer clears, rescans, and redraws the user Maker card after every click. Updated the current version to `0.61.2(253)`.

## 252

- Date: 2026-09-30
- Version: 0.61.1
- Summary: Keeps the selected chapter after jumping back to its source.
- Notes: A temporary loading snapshot from the same source tab no longer resets the chapter reader before the real page snapshot arrives. If a host rerender changes `markerKey`, Polaris restores the selected chapter by title and parent path; actual tab changes, route changes, and unsupported pages still clear the previous conversation state. Updated the current version to `0.61.1(252)`.

## 251

- Date: 2026-09-30
- Version: 0.61.0
- Summary: Aligns the chapter directory hierarchy with the source content shown in the reader.
- Notes: Window chapters are rebuilt from the current assistant replies, stop at reply boundaries, and use the same source nodes for directory hierarchy and body ranges. Parent chapters include their descendants, list-item chapters show the complete source row, nested items are indented, searches show parent paths, and selection remains attached to `markerKey` during updates. Updated the current version to `0.61.0(251)`.

## 250

- Date: 2026-09-30
- Version: 0.60.2
- Summary: Keeps the selected chapter aligned with its reading content and unifies the directory controls.
- Notes: After changing chapters, the active directory item is scrolled fully into view and matches the article below. The chapter list and directory button now share one surface, and the directory button uses the same circular treatment as Settings. Updated the current version to `0.60.2(250)`.

## 249

- Date: 2026-09-30
- Version: 0.60.1
- Summary: Restores the chapter list and inline reading layout with an expandable directory card.
- Notes: The directory button expands the existing chapter list over the reading area without moving the chapter content. Rows keep their full height, long titles wrap in the expanded list, and the list can cover the area above the article while keeping the brand row visible. Removes the dropdown and modal while retaining Markdown rendering. Updated the current version to `0.60.1(249)`.

## 248

- Date: 2026-09-30
- Version: 0.60.0
- Summary: Adds a compact chapter picker, an expandable table of contents, and Markdown reading cards.
- Notes: Chapters can be selected from a dropdown or the existing styled directory in a full-height dialog that overlays the reading card without moving it. Chapter content now renders supported Markdown blocks and inline formatting in a bordered card. Updated the current version to `0.60.0(248)`.

## 247

- Date: 2026-09-30
- Version: 0.59.7
- Summary: Hides the default floating platform icon before a supported platform is active.
- Notes: The window header now renders a platform favicon only for a recognized supported route, so the initial no-platform state keeps the brand and settings controls without a misleading Polaris icon. Updated the current version to `0.59.7(247)`.

## 246

- Date: 2026-09-29
- Version: 0.59.6
- Summary: Recognizes shared ChatGPT user turns marked with `data-turn="user"`.
- Notes: ChatGPT user-message discovery now treats the current shared-conversation turn marker as authoritative while retaining role and hidden-heading fallbacks. Updated the current version to `0.59.6(246)`.

## 245

- Date: 2026-09-29
- Version: 0.59.5
- Summary: Restores user Maker cards on current ChatGPT conversation turns.
- Notes: ChatGPT user-message discovery now supports current `conversation-turn` wrappers while retaining legacy role attributes, strips the visible “You said” label from previews, and keeps nested wrappers from producing duplicate user groups. Updated the current version to `0.59.5(245)`.

## 244

- Date: 2026-09-29
- Version: 0.59.4
- Summary: Prevents Gemini display-contents scans from passing non-elements to getComputedStyle.
- Notes: Marker visibility scanning now ignores comment and other non-element child nodes while preserving text-node visibility and element-box checks. Updated the current version to `0.59.4(244)`.

## 243

- Date: 2026-09-29
- Version: 0.59.3
- Summary: Keeps expanded user Maker rows left aligned after interaction.
- Notes: Expanded window Maker cards and their text wrappers explicitly retain left alignment and zero text indentation after a user-group click. Updated the current version to `0.59.3(243)`.

## 242

- Date: 2026-09-29
- Version: 0.59.2
- Summary: Locks window Maker text to the left edge on Gemini and other platforms.
- Notes: Window Maker buttons and their text wrappers now explicitly reset flex alignment, text alignment, margins, padding, and text indentation so Gemini user messages do not appear centered while loading. Updated the current version to `0.59.2(242)`.

## 241

- Date: 2026-09-29
- Version: 0.59.1
- Summary: Removes excess Maker text indentation during window rendering.
- Notes: Folded and earlier Maker rows now align their text to the left edge. Hidden streaming indicators no longer reserve space, while active AI streaming shows a compact 10px loader on the left. Updated the current version to `0.59.1(241)`.

## 240

- Date: 2026-09-29
- Version: 0.59.0
- Summary: Gives Polaris settings a focused page-navigation header.
- Notes: Settings now use a cleaner circular gear icon. Entering settings replaces the brand header with a back-navigation bar and removes the duplicate in-body title and back button. Updated the current version to `0.59.0(240)`.

## 239

- Date: 2026-09-29
- Version: 0.58.0
- Summary: Simplifies the Polaris window title bar with a centered platform icon and circular settings control.
- Notes: The active platform is represented by its bundled favicon in a floating centered title-bar control. Settings now use a circular icon button with an accessible label and tooltip. Model labels are removed from the window header so platforms without model metadata keep the same layout. Updated the current version to `0.58.0(239)`.

## 238

- Date: 2026-09-29
- Version: 0.57.0
- Summary: Redesigns the browser side panel and standalone Polaris window around a warm terracotta visual system.
- Notes: The two window surfaces now share a responsive brand header, warm light and dark palettes, quieter left/right Maker cards, clear search-empty recovery, a compact chapter selector, and grouped settings entered from the brand area. Settings restore the previous view, search focus, and scroll position. Streaming updates retain keyed rows and use only a fixed loading indicator. The in-page floating panel, protocols, and stored configuration remain unchanged. Updated the current version to `0.57.0(238)`.

## 237

- Date: 2026-09-28
- Version: 0.56.13
- Summary: Reconciles Home and Side Panel Maker rows in place during AI streaming.
- Notes: The navigation body and Maker list now preserve keyed DOM nodes instead of rebuilding on every snapshot. Existing user-group text is written once and remains stable, while changing AI rows update in place with a reserved loading icon and text-color breathing. Snapshot revisions no longer reset conversation-scoped window state. Updated the current version to `0.56.13(237)`.

## 236

- Date: 2026-09-28
- Version: 0.56.12
- Summary: Keeps user Maker text stable while AI content streams.
- Notes: Existing user Maker rows are no longer rewritten during AI streaming scans, preventing transient text, width, and layout changes. Normal renders still synchronize the final user content, while the active AI Maker keeps the loading icon and text-color breathing treatment. Updated the current version to `0.56.12(236)`.

## 235

- Date: 2026-09-28
- Version: 0.56.11
- Summary: Keeps temporarily hidden assistant nodes out of the Chrome extension error list.
- Notes: A scan that only finds hidden or pre-rendered assistant nodes now emits one readable info line instead of a warning with an object argument. The scan behavior is unchanged, while Chrome no longer records the normal temporary state as an extension error or renders `[object Object]`. Updated the current version to `0.56.11(235)`.

## 234

- Date: 2026-09-28
- Version: 0.56.10
- Summary: Stabilizes AI Maker cards while response content streams.
- Notes: AI Maker cards now keep a stable width and single-line ellipsis while their titles update. Only the currently changing AI Maker shows a reserved left-side loading icon and text-color breathing, which stops after a short quiet period and respects reduced-motion preferences. Updated the current version to `0.56.10(234)`.

## 233

- Date: 2026-09-28
- Version: 0.56.9
- Summary: Unifies the side panel, in-page navigation, and in-page settings on one flat token palette.
- Notes: Shared CSS variables replace hardcoded colors. Surfaces use 1px borders, 6/8/12 radii, and 400/500/600 weights, with visible focus rings and reduced-motion handling. The ChatGPT model name is shown once in the window header. User cards no longer repeat the same text as title and preview. Liquid-glass displacement is disabled while the generator stays in place. Updated the current version to `0.56.9(233)`.

## 232

- Date: 2026-09-28
- Version: 0.56.8
- Summary: Prevents duplicate route-fallback warnings from polluting the extension error page.
- Notes: Route fallback delivery diagnostics are now emitted as a readable single-line info message instead of a warning with an object argument. Identical results for the same route are suppressed, while delivery behavior remains unchanged. Regression tests cover readable formatting, duplicate suppression, and the absence of the old warning. Updated the current version to `0.56.8(232)`.

## 231

- Date: 2026-09-28
- Version: 0.56.7
- Summary: Restores ChatGPT Maker jumps inside reverse-flow conversation scrollers.
- Notes: ChatGPT's conversation scroller can use `display: flex` with `flex-direction: column-reverse`, where upward positions require a negative `scrollTop`. Polaris now detects that layout and delegates the jump to the target element's native `scrollIntoView`, while normal scroll containers keep the existing header-offset calculation. Regression tests cover both paths. Updated the current version to `0.56.7(231)`.

## 230

- Date: 2026-09-27
- Version: 0.56.6
- Summary: ChatGPT adapter reads both legacy role messages and hashed CSS-module responses.
- Notes: chatgpt.com now renders assistant bodies as `MarkdownRoot-*` with `Heading-*`, `Paragraph-*`, `Blockquote-*`, `HorizontalRule-*`, and `VisualizationBlock-*`. The ChatGPT adapter keeps `[data-message-author-role]` and `[data-message-role]` user and assistant nodes, plus `.markdown` / `.prose`, and also treats an unwrapped `MarkdownRoot-*` as the assistant message. Inner bodies are not counted as a second message. Fixture tests cover the legacy conversation and the hashed response, including both in one thread. Updated the current version to `0.56.6(230)`.

## 229

- Date: 2026-09-27
- Version: 0.56.5
- Summary: Reads sections from hashed CSS-module markdown roots.
- Notes: `MarkdownRoot-*` and `Heading-*` class hashes did not match the platform selectors. The shared `[class*="markdown"]` fallback is case-sensitive, so the route fallback scanned the page, found no message nodes, and the side panel stayed empty. Prefix selectors now match those hash suffixes, including `h1`-`h6` inside the markdown root. The routine route fallback log is `console.info` and includes message-node, section, background, and side-panel delivery counts. Real delivery failures stay `console.warn`. Updated the current version to `0.56.5(229)`.

## 228

- Date: 2026-09-27
- Version: 0.56.4
- Summary: Recovers side-panel sections after the route bridge changes the URL.
- Notes: The injected `src/route-bridge.js` tag means the content script has started. A later `pushState` or `replaceState` cleared the snapshot and waited for a message mutation that does not arrive when the conversation DOM is already mounted. The side panel then kept republishing that empty cache. If that wait sees no new message node, a short fallback reads the DOM already on the page. A state request during the wait still republishes the cleared snapshot, so the previous conversation does not return before the new DOM arrives. A request with no cached containers scans again. A route-bridge load error is logged with `[Polaris]`. Updated the current version to `0.56.4(228)`.

## 227

- Date: 2026-09-27
- Version: 0.56.3
- Summary: Sends sections from display:contents message wrappers to the side panel.
- Notes: ChatGPT and Gemini often wrap a message in `display:contents`, which has no layout box. The scanner treated those wrappers as invisible, published an empty snapshot, and the side panel stayed on "No conversation here" while the headings were on the page. A contents wrapper is now visible when one of its children has a box. If assistant nodes are still discarded, the content script logs `[Polaris]`. A page snapshot that is not forwarded because the tab is not the current source tab is also logged. Updated the current version to `0.56.3(227)`.

## 226

- Date: 2026-09-27
- Version: 0.56.2
- Summary: Restores page snapshots when an already-open tab is injected without the i18n script.
- Notes: The declarative content script still runs `assets/i18n.js` before `src/content.js`. The scripting fallback now injects every content-script CSS and JS file from `chrome.runtime.getManifest()`, in that order, so Vite hashing cannot leave `content.js` without `PolarisI18n`. `content.js` logs `[Polaris]` and keeps observing the page if i18n is missing, and the existing instance guard still skips a second mount. Injection failures are logged. The repository root is no longer an extension package: root `manifest.json` is removed, `manifest.build.json` is the only manifest source, and the release check rejects a root manifest or a built manifest that points at a missing `dist/` file. Updated the current version to `0.56.2(226)`.

## 225

- Date: 2026-09-26
- Version: 0.56.1
- Summary: Restores content-script DOM access when an existing target tab has no receiver.
- Notes: After a supported target tab rejects the first state or command message, the service worker injects the packaged `src/content.js` and `src/styles.css` through the scripting API, retries the message while the content script starts, and keeps the existing DOM scan in the page context. A per-frame instance guard prevents duplicate observers and UI when declarative and dynamic injection overlap. Updated the current version to `0.56.1(225)`.

## 224

- Date: 2026-09-26
- Version: 0.56.0
- Summary: Adds a native browser side panel for the Polaris interface.
- Notes: The extension action now opens `sidepanel.html` through the browser Side Panel API, reusing navigation, Chapter View, settings, active supported-tab tracking, and the existing runtime message bridge. Browsers without the Side Panel API keep the standalone popup fallback. The source and built manifests, Vite entry points, side-panel readiness handling, release notes, README, and generated `dist/` output are synchronized. Updated the current version to `0.56.0(224)`.

## 223

- Date: 2026-09-22
- Version: 0.55.1
- Summary: Prevents unrelated page images from being assigned to user Makers.
- Notes: Maker thumbnails now accept only verified ChatGPT or Gemini user-upload attachment images owned by the same user message. Other platform images remain disabled until a semantic attachment selector is verified. Broken thumbnails are removed from the standalone window while preserving Maker text. Updated the current version to `0.55.1(223)`.

## 222

- Date: 2026-09-20
- Version: 0.55.0
- Summary: Refines the Polaris Maker surface and unrestricted search.
- Notes: The standalone window now uses a low-saturation blue-orange glass background, search accepts Chinese and unrestricted Unicode text while preserving Unicode-aware title matching, only user groups show chevrons, Maker cards use larger corners, the search and Tab controls use larger rounded corners with a neutral iOS-like light-gray segmented Tab surface, and the empty state shows bundled platform favicons below its explanatory copy. The window observes browser tab activation, URL updates, focus changes, and `prefers-color-scheme`, retrying supported-page state until the content script responds. Opening the extension page as a regular browser tab now keeps the existing conversation tab as the source instead of treating the whole browser window as Polaris. The source and built window entries load those images as regular image URLs. Updated the current version to `0.55.0(222)`.
- Release maintenance: The GitHub Release workflow now publishes and verifies the versioned ZIP plus the stable `Polaris-AI.zip` alias through a Draft Release. This changes release infrastructure only and intentionally does not consume a new extension build number.

## 221

- Date: 2026-09-20
- Version: 0.54.1
- Summary: Hardens standalone window reuse and refines the popup into a native utility-window surface.
- Notes: Cached window IDs are validated against the popup type and extension window URL, minimized windows are restored before focus, and focus races recreate the popup. The window keeps the browser's native close controls, uses a flatter tool-window layout, and preserves navigation, Chapter View, settings, and source-tab switching. Updated the current version to `0.54.1(221)`.

## 220

- Date: 2026-09-18
- Version: 0.54.0
- Summary: Moves Polaris navigation into a standalone browser window.
- Notes: Clicking the extension icon opens or focuses one movable Polaris window. The window follows the active supported tab, renders Maker navigation, Chapter View, and settings with a Dia inspired glass layout, shows platform empty state on unsupported pages, and focuses the source tab after a Maker jump. Updated the current version to `0.54.0(220)`.

## 219

- Date: 2026-09-18
- Version: 0.53.10
- Summary: Reuses the main navigation chevron geometry in the Maker list.
- Notes: User and folded-group Maker chevrons now share the main navigation's 6px border geometry and optical centering offsets. Updated the current version to `0.53.10(219)`.

## 218

- Date: 2026-09-18
- Version: 0.53.9
- Summary: Centers all navigation arrows and dropdown chevrons optically.
- Notes: Control, Maker, fold, chapter-copy, and image-preview arrows now use fixed centered geometry with directional optical offsets. Updated the current version to `0.53.9(218)`.

## 217

- Date: 2026-09-17
- Version: 0.53.8
- Summary: Staggers Maker bubbles in the layout previews.
- Notes: Maker preview rows now use alternating offsets and widths so the list reads as separate staggered bubbles in both layout cards. Updated the current version to `0.53.8(217)`.

## 216

- Date: 2026-09-17
- Version: 0.53.7
- Summary: Removes decorative Mac traffic lights from layout previews.
- Notes: Layout previews now keep only the browser frame, capsule navigation, and white-background Maker list illustration. Updated the current version to `0.53.7(216)`.

## 215

- Date: 2026-09-17
- Version: 0.53.6
- Summary: Refines layout previews with Mac controls and Maker list content.
- Notes: Layout cards now show white-background Maker rows, larger capsule controls, and the Sidebar capsule group on the right.

## 214

- Date: 2026-09-15
- Version: 0.53.5
- Summary: Replaces layout setting pills with visual Top of Window and Sidebar previews.
- Notes: The Layout setting now uses accessible radio cards with browser-style previews, localized captions, and selected/focus states.

## 213

- Date: 2026-09-15
- Version: 0.53.4
- Summary: Keeps the portrait Maker arrangement inside a bounded vertical Sidebar container.
- Notes: Vertical Sidebar Maker rows now fill only the bounded Maker pane, preserving left-aligned AI entries and right-aligned user entries without spreading them across the viewport. The vertical container width is recalculated from the current control and viewport sizes when switching layouts. Updated the current version to `0.53.4(213)`.

## 212

- Date: 2026-09-15
- Version: 0.53.3
- Summary: Constrains the vertical Maker pane after a layout overflow regression.
- Notes: The vertical Maker pane and Maker rows are bounded to the Sidebar Maker width again, preventing AI and user entries from spreading to opposite viewport edges. The vertical search control remains right-aligned and icon-only when unfocused. Updated the current version to `0.53.3(212)`.

## 211

- Date: 2026-09-15
- Version: 0.53.2
- Summary: Restores the portrait-style Maker list arrangement in the vertical Sidebar.
- Notes: The vertical Maker pane now fills the available left column so AI Maker rows align left and user Maker rows align right while remaining vertically stacked. The search control stays right-aligned and icon-only when unfocused. Horizontal capsule layout remains unchanged. Updated the current version to `0.53.2(211)`.

## 210

- Date: 2026-09-15
- Version: 0.53.1
- Summary: Makes vertical Sidebar navigation icon-only and adds dedicated Chapters and About icons.
- Notes: The vertical layout now hides navigation text labels and the collapse chevron while retaining accessible labels on all three tabs. Chapters uses the supplied book-open SVG and About & Settings uses the supplied information SVG. Horizontal capsule layout remains unchanged. Updated the current version to `0.53.1(210)`.

## 209

- Date: 2026-09-15
- Version: 0.53.0
- Summary: Adds a switchable vertical right Sidebar layout for the main navigation and Maker list.
- Notes: About & Settings now offers Horizontal capsule and Vertical right Sidebar layouts. The vertical layout keeps the three main navigation tabs in a draggable right-side stack and places the Maker search/list pane to its left across viewport sizes. Existing Maker scanning, jumping, scrolling, folding, search, themes, and floating Active Maker behavior remain unchanged. Updated the current version to `0.53.0(209)`.

## 208

- Date: 2026-09-15
- Version: 0.52.0
- Summary: Adds an X profile entry beside the settings footer email action.
- Notes: About & Settings now shows an accessible X profile link before email and GitHub Issue. The link opens `https://x.com/JefferyHo_` in a new tab and reuses the existing Footer contact styling. Updated the current version to `0.52.0(208)`.

## 207

- Date: 2026-09-14
- Version: 0.51.5
- Summary: Adds an in-page image preview gallery for user Maker tooltip images.
- Notes: Clicking only the image in a user Maker tooltip opens a Polaris modal using the safe image URLs already present in the message. Multi-image messages support previous/next controls, a counter, keyboard arrow navigation, Escape, backdrop click, close control, scroll locking, focus restoration, and localized load-failure fallback. The preview backdrop and content surface now read the current AI content background color, apply the shared frosted-glass blur treatment without a fixed dark fill, and reuse the Chapter View close-button definition. Gallery navigation buttons reuse the Chapter View light-gray default action background with dark-gray text, image shadows are removed, and tooltip thumbnails show a top-right magnifier affordance with the shared light-gray background. The Maker button remains dedicated to expand/collapse. Updated the current version to `0.51.5(207)`.

## 206

- Date: 2026-09-14
- Version: 0.51.4
- Summary: Adds user-uploaded image thumbnails to Makers on every supported platform.
- Notes: User Makers now reuse the first safe HTTPS or same-origin blob image in their message, show `+N` for additional images, and retain a thumbnail-only Maker for image-only messages. Gemini attachment URLs are rescanned when lazy-loaded, and page-level `mavatar` classes no longer filter valid attachments. The user-title tooltip shows a 112×112 first-image preview matching the message thumbnail, is horizontally aligned beside the Maker and vertically centered, and omits the visible `图片` description for image-only messages while retaining localized accessibility labels. Maker and floating Active Maker tooltips share one z-index token, and the hovered Maker row is raised to that token so the tooltip stays above other Makers. Failed thumbnails preserve Maker expand/collapse behavior. No images are stored or uploaded. Updated the current version to `0.51.4(206)`.

## 205

- Date: 2026-09-14
- Version: 0.51.3
- Summary: Prevents Chinese user Maker titles from expanding their capsule.
- Notes: User Maker preview text now enforces its local font, single-line layout, and clipping against host-page typography rules, while preserving the expand/collapse chevron. Updated the current version to `0.51.3(205)`.

## 204

- Date: 2026-09-11
- Version: 0.51.2
- Summary: Keeps navigation Tab widths at their English-label baseline and truncates long user Maker titles.
- Notes: Navigation, Chapters, and About & Settings retain English-label minimum widths in Chinese. Long user Maker titles now use single-line ellipsis while retaining the expand/collapse chevron. Updated the current version to `0.51.2(204)`.

## 203

- Date: 2026-09-11
- Version: 0.51.1
- Summary: Uses concise supported platform names without company prefixes.
- Notes: README and Settings now display Claude, Gemini, Grok, Doubao, Kimi, Qwen, Yuanbao, and Diandian AI as concise platform names. Updated the current version to `0.51.1(203)` and regenerated `dist/` after `pnpm check` and `pnpm test`.

## 202

- Date: 2026-09-11
- Version: 0.51.0
- Summary: Adds Grok navigation support.
- Notes: Grok pages use semantic `main [data-testid="assistant-message"] .response-content-markdown.markdown` and `main [data-testid="user-message"]` containers for user grouping, headings, lists, tables, streaming updates, search, navigation, and Chapter View. Grok defaults to H1-H3, unordered-list, and bold-text markers; ordered lists remain disabled by default. Added `Doc/grok-support.md` and platform/Manifest regression tests. Run `pnpm check`, `pnpm test`, and one final `pnpm build`; confirm `dist/manifest.json` is `0.51.0(202)`. Signed-in Grok live interaction validation remains a separate acceptance step.

## 201

- Date: 2026-09-11
- Version: 0.50.0
- Summary: Adds Google Gemini navigation support.
- Notes: Gemini pages now use semantic `model-response message-content` and `user-query user-query-content` containers for user grouping, headings, lists, tables, streaming updates, search, navigation, and Chapter View. Gemini defaults to H1-H3, unordered-list, and bold-text markers; ordered lists remain disabled by default. Added `Doc/gemini-support.md` and platform/Manifest regression tests. Run `pnpm check`, `pnpm test`, and one final `pnpm build`; confirm `dist/manifest.json` is `0.50.0(201)`. Signed-in Gemini live interaction validation remains a separate acceptance step.

## 200

- Date: 2026-09-09
- Version: 0.49.2
- Summary: Replaces UTM-only support attribution with a same-origin landing entry.
- Notes: The settings and update-note support links now open `/entry/extension/`, allowing the landing page to pass `polaris_extension` through tab-scoped session storage when browsers remove UTM parameters. The extension itself sends no analytics. Run `pnpm check`, `pnpm test`, and one final `pnpm build`; confirm `dist/manifest.json` is `0.49.2(200)` and the existing support-page destination remains available.

## 199

- Date: 2026-09-09
- Version: 0.49.1
- Summary: 修复指针捕获导致的主导航按钮无法点击。
- Notes: 控制拖动现在按下后捕获最近的交互按钮/链接，避免 `click` 目标被重定向到整个控制胶囊；点击胶囊空白仍捕获胶囊本身。新增主导航指针捕获目标回归测试；`pnpm check` 通过，`pnpm test` 通过 164/164，最终 `pnpm build` 完成；`dist/manifest.json` 为 `0.49.1(199)`。登录态浏览器中的窄视口和七个平台手动验收仍待执行。

## 198

- Date: 2026-09-09
- Version: 0.49.0
- Summary: 恢复窄视口导航拖动并增加脱敏诊断日志导出。
- Notes: 抽离可测试的指针拖动生命周期，按 4px 阈值保留点击与列表原生滚动；控制胶囊和 Maker 卡片在 `pointerdown` 后捕获指针，并由 `pointerup`、`pointercancel`、`lostpointercapture`、窗口失焦、页面隐藏、`pagehide`、路由重置和根节点移除共享清理路径。异常结束回滚未保存的控制位置。诊断日志使用当前标签页 `sessionStorage`，最多 200 条事件和 128 KiB 事件数据，字段白名单排除正文、标题、完整 URL、账号信息、提示词和堆栈；设置页支持下载或下载后打开 `mailto:` 草稿，附件需手动添加。新增 8 项生命周期/导出/脱敏测试和 3 项接入测试；`pnpm check` 通过。最终 `pnpm test` 与单次 `pnpm build` 将在验收阶段记录，真机窄视口和七个平台手动验证仍待解锁后执行。

## 197

- Date: 2026-09-09
- Version: 0.48.4
- Summary: 即时同步页面、系统和浏览器主题变化。
- Notes: `prefers-color-scheme` 和页面主题属性变化现在通过独立的可销毁监听器在下一帧更新导航根节点与设置面板，不触发 Maker 重扫；保留页面实色背景优先、系统主题透明背景回退的判定顺序。主题测试通过 8/8，`pnpm test` 通过 151/151，`pnpm check` 通过，最终 `pnpm build` 完成；`dist/manifest.json` 为 `0.48.4(197)`。支持平台的登录态浏览器手动切换验收仍待执行。

## 196

- Date: 2026-09-08
- Version: 0.48.3
- Summary: Reduces long-conversation Maker scan and streaming-update work.
- Notes: The scan reuses visibility and layout reads, queries heading candidates once per assistant container, resolves headings through the nearest assistant ancestor, skips unrelated host mutations, and keeps the existing Maker recognition priority. `pnpm test` passed 146/146, `pnpm check` passed, and the final single `pnpm build` will be recorded after verification; live signed-in Performance validation remains pending.

## 195

- Date: 2026-09-08
- Version: 0.48.2
- Summary: Isolates Maker-list overscroll from the host conversation scroll container.
- Notes: The native Maker-list scroll remains unchanged, while vertical overscroll containment prevents wheel and trackpad input over Maker cards from chaining into the conversation at the list boundaries. `pnpm test` passed 141/141, `pnpm check` passed, and the final single `pnpm build` completed successfully; generated `dist/manifest.json` is `0.48.2(195)`. Live signed-in validation remains pending.

## 188

- Date: 2026-09-01
- Version: 0.44.4
- Summary: Deduplicates adjacent H1/H2 representations of the same text Maker.
- Notes: Doubao can expose the same semantic title as consecutive H1 and H2 nodes. Adjacent text Makers within one user-reply group now deduplicate by normalized title without comparing level, preserving the first node for navigation. Different titles, non-adjacent repeats, table Makers, and video Makers remain distinct. `pnpm test` passed 128/128, `pnpm check` passed, and the final single `pnpm build` completed successfully; `dist/manifest.json` is `0.44.4(188)`. Live signed-in validation remains pending for ChatGPT, Doubao, Kimi, Qianwen, Yuanbao, and Xiaohongshu Diandian.

## 187

- Date: 2026-09-01
- Version: 0.44.3
- Summary: Deduplicates repeated Makers across sibling response nodes in one user-reply group.
- Notes: The first pass used the outer assistant container as its boundary, but Doubao can render one answer in sibling containers. Deduplication now runs after user-group association, so adjacent text headings with the same level and normalized title collapse even when they originate from sibling nodes. Separate user questions, non-adjacent repeats, table Makers, and video Makers remain distinct. `pnpm test` passed 127/127, `pnpm check` passed, and the final single `pnpm build` completed successfully; `dist/manifest.json` is `0.44.3(187)`. Live signed-in validation remains pending for ChatGPT, Doubao, Kimi, Qianwen, Yuanbao, and Xiaohongshu Diandian.

## 186

- Date: 2026-09-01
- Version: 0.44.2
- Summary: Deduplicates adjacent repeated text Makers within one AI reply across all supported platforms.
- Notes: Heading collection now keeps the first of two adjacent text headings only when they share the same outer assistant-response container, level, and normalized title. Different replies, non-adjacent repeats, table Makers, and video Makers remain distinct. `pnpm test` passed 125/125, `pnpm check` passed, and the final single `pnpm build` completed successfully; `dist/manifest.json` is `0.44.2(186)`. Live signed-in validation remains pending for ChatGPT, Doubao, Kimi, Qianwen, Yuanbao, and Xiaohongshu Diandian.

## 185

- Date: 2026-09-01
- Version: 0.44.1
- Summary: Keeps Settings scrolling stable during long conversations.
- Notes: A stable visible-settings signature skips Shadow DOM replacement during unrelated host-page mutations. A genuine settings update preserves the settings body's scroll position, so the bottom Marker filter controls remain reachable. `pnpm test` passed 119/119, `pnpm check` passed, and the final single `pnpm build` completed successfully; `dist/manifest.json` is `0.44.1(185)`. Live signed-in long-conversation validation remains pending because no controllable browser session is available.

## 184

- Date: 2026-09-01
- Version: 0.44.0
- Summary: Makes Maker stacks and user groups expanded by default.
- Notes: User groups and Maker stacks now use collapsed-key state, so every new group starts expanded and only an explicit click can hide it. Active Maker scrolling only synchronizes selection and never changes either group state. `pnpm test` passed 116/116, `pnpm check` passed, and the final `pnpm build` completed successfully; `dist/manifest.json` is `0.44.0(184)`. Live signed-in visual validation remains pending.

## 183

- Date: 2026-09-01
- Version: 0.43.3
- Summary: Keeps the scrolling Maker list below the search bar.
- Notes: The scrolling list has an explicit lower stacking layer while the search control has the higher layer, so the list and its shadow buffer cannot cover the field. `pnpm test` passed 116/116, `pnpm check` passed, and the final `pnpm build` completed successfully; `dist/manifest.json` is `0.43.3(183)`. Live visual validation remains pending.

## 182

- Date: 2026-09-01
- Version: 0.43.2
- Summary: Removes Maker snapshots and rebuilds navigation solely from mounted DOM.
- Notes: The release clears only legacy `polaris.makerSnapshot.v1/v2` keys and their indexes once, then stores a non-conversation cleanup marker. It retains route notifications only, waits for a host DOM mutation after navigation, and no longer rehydrates, reads conversation APIs, or scrolls to recover unmounted Makers. `pnpm test` passed 115/115 and `pnpm check` passed before the final verification build; `dist/manifest.json` is `0.43.2(182)`. Live signed-in route-switch and expanded-group validation remains pending because this automated run has no controllable extension session.

## 181

- Date: 2026-09-01
- Version: 0.43.1
- Summary: Prevents stale ChatGPT Makers during session changes and removes active history loading.
- Notes: A route activation now invalidates the prior ChatGPT session and removes the queue immediately. Only a response confirmed for the current route can hydrate its snapshot and mount AI Makers; stale callbacks and assistant IDs remain excluded. The historical Maker scan, its interaction lock, UI, localization, styles, tests, and release note were removed without deleting existing local snapshots. `pnpm test` passed 177/177 and `pnpm check` passed before the final single build; live signed-in ChatGPT route-switch and expanded-group validation remains pending.

## 180

- Date: 2026-08-28
- Version: 0.43.0
- Summary: Adds explicit, cancellable loading of historical Makers on every supported platform.
- Notes: A dedicated history card now scans earlier host content without reusing the local earlier-question disclosure. ChatGPT refreshes its active branch before the shared DOM scan, while the other platforms use controlled conversation scrolling. Each run is scope-isolated, lasts at most ten seconds, keeps incrementally reconciled records, reports partial ChatGPT results, and restores the reading position by message anchor, bottom distance, or original scroll position. Conversation and Maker navigation locks are released on every terminal path, with keyboard and pointer cancellation preserved. `pnpm test` passed 195/195, `pnpm check` passed, and the single `pnpm build` completed successfully; `dist/manifest.json` is `0.43.0(180)`. Live unpacked-extension validation on signed-in ChatGPT and non-ChatGPT long conversations remains pending because no controllable logged-in extension session was available in this automated run.

## 179

- Date: 2026-08-28
- Version: 0.42.4
- Summary: Keeps every user Maker group collapsed by default and rebuilds runtime Maker ordering on refresh.
- Notes: Latest, previous, and newly streamed user groups now remain collapsed until the user expands them or search temporarily reveals a match. Refresh and route activation restart the page-memory `marker-N` sequence while snapshots retain stable `makerKey` values. ChatGPT rebuilds from the full active branch; partial observations on other platforms preserve cached group and Maker order, insert identified records by nearby anchors, and append unanchored memory-only Makers after cached history. `pnpm test` passed 174/174, `pnpm check` passed, and the single `pnpm build` completed successfully; `dist/manifest.json` is `0.42.4(179)`. Live unpacked-extension refresh and route-switch validation remains pending because it was not available in this automated run.

## 178

- Date: 2026-08-28
- Version: 0.42.3
- Summary: Restores historical Maker snapshots and DOM mappings when assistant IDs are temporarily unavailable.
- Notes: Stable conversations now identify responses by platform, stable user group, and assistant ordinal; real assistant IDs are runtime aliases that migrate existing v2 records without changing `makerKey`. ChatGPT uses its active branch plus confirmed DOM group order, and ambiguous partial multi-reply DOM remains memory-only; other platforms derive identities only for verified user groups and otherwise remain memory-only. Restored 21, 25, or 80-group histories keep the 20-group default and expose the earlier-question entry. `pnpm test` passed 167/167, `pnpm check` passed, and the final `pnpm build` completed successfully; `dist/manifest.json` is `0.42.3(178)`. The build was regenerated after review found and fixed the ambiguous ChatGPT fallback. Live unpacked-extension refresh and remapping validation on ChatGPT and another signed-in platform remains pending because the controllable browser had no open signed-in extension session.

## 177

- Date: 2026-08-28
- Version: 0.42.2
- Summary: Reduces Maker-list compositing cost while preserving native high-precision scrolling.
- Notes: AI Makers, user groups, fold cards, and the floating Active Maker now retain their existing backgrounds, borders, shadows, active colors, blur, and saturation without creating per-element SVG displacement or chromatic-aberration filters. Controls and search keep the full liquid-glass effect. Active tracking only toggles the previous and next elements, and floating scroll updates no longer calculate a filter. Native passive wheel scrolling, the 4 px drag threshold, and manual-scroll ownership remain unchanged. `pnpm test` passed 151/151, `pnpm check` passed, and the single `pnpm build` completed successfully; `dist/manifest.json` is `0.42.2(177)`. Live unpacked-extension Performance and light/dark visual validation in long static and streaming ChatGPT conversations remains pending because no controllable signed-in extension session was available.

## 176

- Date: 2026-08-28
- Version: 0.42.1
- Summary: Removes Maker-list main-thread work from the wheel and scroll hot paths.
- Notes: Maker, user-group, and fold cards now use native browser wheel scrolling and only cancel the temporary 1.2-second Active Maker positioning; the transparent extension area no longer captures wheel input. A cached active-element tracker updates at most the previous and next Maker, floating-state scroll work uses that cache, and liquid-glass filters no longer refresh across the full list during ordinary scrolling. Card dragging retains its 4 px threshold and manual-scroll ownership. `pnpm test` passed 150/150, `pnpm check` passed, and the single `pnpm build` completed successfully; `dist/manifest.json` is `0.42.1(176)`. Live unpacked-extension Performance validation in a long static and streaming ChatGPT conversation remains pending because no controllable signed-in extension session was available.

## 175

- Date: 2026-08-28
- Version: 0.42.0
- Summary: Extends the resilient Maker snapshot model to every supported AI chat platform.
- Notes: ChatGPT, Doubao, Kimi, Qianwen, Yuanbao, and Xiaohongshu Diandian now share platform-aware Maker identity, reconciliation, DOM remapping, and missing-target recovery. Version 2 stores an independent seven-day, 20-conversation, 2 MB LRU namespace per platform; unverified conversation or message identities remain memory-only, and one platform's Storage failure does not disable another. ChatGPT v1 snapshots migrate lazily without changing Maker keys. `pnpm test` passed 142/142, `pnpm check` passed, and the final `pnpm build` completed successfully; `dist/manifest.json` is `0.42.0(175)`. Live unpacked-extension validation across the five newly migrated platforms remains pending because no controllable browser session with the extension and signed-in conversations was available.

## 174

- Date: 2026-08-28
- Version: 0.41.1
- Summary: Lets manual Maker grouping and scrolling override the active item.
- Notes: Stack and user groups can remain collapsed while one of their Makers stays selected. Dragging more than 4 px from any Maker or group card scrolls the queue and suppresses the click, while a light click keeps the existing jump or collapse action. Wheel, trackpad, and drag input continue to cancel temporary Active Maker positioning. `pnpm test` passed 118/118, `pnpm check` passed, and the single `pnpm build` completed successfully; `dist/manifest.json` is `0.41.1(174)`. Live unpacked-extension validation remains pending because no controllable Chrome session was available.

## 173

- Date: 2026-08-28
- Version: 0.41.0
- Summary: Adds resilient local snapshots for ChatGPT Makers.
- Notes: ChatGPT Makers now use stable keys and seven-day `chrome.storage.local` snapshots containing only user first-line previews, Maker titles, and positioning metadata. Snapshots keep at most 20 conversations or 2 MB, are not synchronized, and fall back to the in-memory model when storage is unavailable. Cached Makers attempt a two-second DOM remap before restoring the previous scroll position and showing the not-loaded notice. `pnpm test` passed 113/113, `pnpm check` passed, and the single `pnpm build` completed successfully; `dist/manifest.json` is `0.41.0(173)`.

## 172

- Date: 2026-08-27
- Version: 0.40.0
- Summary: Adds consent-based attribution for the Polaris support entry.
- Notes: The extension adds fixed `utm_source=polaris_extension`, `utm_medium=support_entry`, and `utm_campaign=polaris_support` parameters to its settings-header support link. The separate landing page loads GA4 only after an explicit visitor choice and then measures that arrival plus the video-loading play button. The extension sends no telemetry and adds no analytics host permission. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.40.0(172)` and its description remains unchanged. Update the Chrome Web Store privacy disclosure before publishing this version.

## 171

- Date: 2026-08-27
- Version: 0.39.1
- Summary: Moves the support entry into the About & Settings header.
- Notes: The heart control opens `https://jeffery-ho.github.io/polaris-landing/` in a new tab from the settings header's right edge; it is no longer rendered in the draggable navigation header. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.39.1(171)` and its description remains unchanged.

## 170

- Date: 2026-08-27
- Version: 0.39.0
- Summary: Adds a heart-shaped support entry to the Polaris header.
- Notes: The rightmost header control opens `https://jeffery-ho.github.io/polaris-landing/` in a new tab, stays outside the draggable control capsule, and shares the existing liquid-glass surface. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.39.0(170)` and its description remains unchanged.

## 169

- Date: 2026-08-27
- Version: 0.38.8
- Summary: Redirects the former project support page to the standalone landing page.
- Notes: `support.html` now immediately redirects to `https://jeffery-ho.github.io/polaris-landing/` and exposes a no-script fallback link. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.38.8(169)` and its description remains unchanged.

## 168

- Date: 2026-08-27
- Version: 0.38.7
- Summary: Moves the published support page to its dedicated GitHub Pages repository.
- Notes: The canonical support URL is now `https://jeffery-ho.github.io/polaris-landing/`; the original project-page `support.html` remains available as a compatibility entry. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.38.7(168)` and its description remains unchanged.

## 167

- Date: 2026-08-27
- Version: 0.38.6
- Summary: Limits the support video frame to 960px.
- Notes: The video frame uses `width: min(100%, 960px)` so it remains responsive while exposing the PayPal CTA earlier on desktop. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.38.6(167)` and its description remains unchanged.

## 166

- Date: 2026-08-27
- Version: 0.38.5
- Summary: Keeps the support thumbnail visible until the video is ready for uninterrupted playback.
- Notes: The support page preloads its MP4, shows `assets/polaris-introduction-thumbnail.jpg` during loading, and starts playback only after its buffered ranges cover the full video duration. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.38.5(166)` and its description remains unchanged.

## 165

- Date: 2026-08-27
- Version: 0.38.4
- Summary: Adds the Polaris tab icon to the support page.
- Notes: The support page now declares `icons/gpt-voyager-icon-32.png` as its PNG favicon. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.38.4(165)` and its description remains unchanged.

## 164

- Date: 2026-08-27
- Version: 0.38.3
- Summary: Gives the PayPal CTA an Apple Blue liquid-glass treatment.
- Notes: The support page CTA now uses a translucent Apple Blue surface with blur, a light glass edge, inset highlights, and stronger hover elevation while retaining high-contrast white text. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.38.3(164)` and its description remains unchanged.

## 163

- Date: 2026-08-27
- Version: 0.38.2
- Summary: Shows loading feedback before the support video begins playback.
- Notes: The support page now keeps a visible loading prompt until the muted MP4 starts, shows a buffering prompt when playback pauses for data, and calls `video.play()` after `canplay`. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.38.2(163)` and its description remains unchanged.

## 162

- Date: 2026-08-27
- Version: 0.38.1
- Summary: Gives Maker hover tips a compact diffuse shadow.
- Notes: Hover tips now use a centered 12px diffuse shadow with reduced opacity instead of the former 12px-down, 32px-blur shadow. The shadow stays visually close to each Maker, reducing lower-edge clipping without changing tip position, width, or list behavior. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.38.1(162)` and its description remains unchanged.

## 161

- Date: 2026-08-27
- Version: 0.38.0
- Summary: Adds the Polaris support page on GitHub Pages.
- Notes: `support.html` provides the selected light-glass layout with the Chrome Web Store and GitHub Issues links, a responsive muted-autoplay video slot, and a high-contrast direct PayPal CTA. The video source is `assets/polaris-introduction.mp4`; its current source file is approximately 68 MB. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.38.0(161)` and its description remains unchanged.

## 160

- Date: 2026-08-27
- Version: 0.37.6
- Summary: Preserves the full hover-tip shadow around the Maker queue.
- Notes: The scrollable Maker queue expands its shared shadow buffer from 18px to 32px, allowing the 12px-offset, 32px-blur tip shadow to render without lower-edge clipping. The existing shadow, tooltip width, scroll behavior, and four-sided safe padding remain unchanged. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.37.6(160)` and its description remains unchanged.

## 159

- Date: 2026-08-27
- Version: 0.37.5
- Summary: Improves the navigation search placeholder contrast at rest.
- Notes: The navigation search placeholder now uses the theme's secondary text color instead of muted text, keeping it legible against the default main-navigation glass background in both themes. Typed text, hover background, focus behavior, and layout remain unchanged. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.37.5(159)` and its description remains unchanged.

## 158

- Date: 2026-08-27
- Version: 0.37.4
- Summary: Aligns the navigation search bar's default background with the main navigation.
- Notes: The search bar now uses the main navigation glass background by default and switches to its previous input background only while hovered. Search behavior, focus behavior, and layout remain unchanged. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.37.4(158)` and its description remains unchanged.

## 157

- Date: 2026-08-27
- Version: 0.37.3
- Summary: Removes the duplicate leading count badge from folded Maker groups.
- Notes: Folded Maker groups now render the first title followed by the existing remaining-count label and disclosure arrow. The leading total-count badge, its render data, and unused styles are removed; grouping, expansion, ARIA labels, and the compact width limit remain unchanged. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.37.3(157)` and its description remains unchanged.

## 156

- Date: 2026-08-27
- Version: 0.37.2
- Summary: Lets manual Maker-list scrolling override temporary Active Maker positioning.
- Notes: Wheel, trackpad, and actual list-drag input cancel the short Active Maker visibility lease without stopping user-driven list animation. The clicked Maker still receives its initial positioning when the host page settles, while later streaming snapshots preserve the user's viewport and allow that Maker to remain outside the visible list. Route changes, extension invalidation, and missing conversations clear pending positioning frames. Run `pnpm test`, `pnpm check`, then run `pnpm build` exactly once; confirm `dist/manifest.json` is `0.37.2(156)` and its description remains unchanged.

## 155

- Date: 2026-08-27
- Version: 0.37.1
- Summary: Keeps a loaded previous Maker group collapsible while the next reply streams.
- Notes: The ChatGPT unloaded-reply guard now treats existing group Makers as direct evidence that the reply is available, even when assistant conversation metadata briefly lags behind the DOM. Historical groups still show the notice only when they are neither the latest group nor backed by an assistant message or any Maker. Run `pnpm test`, `pnpm check`, then `pnpm build`; confirm `dist/manifest.json` is `0.37.1(155)` and its description remains unchanged.

## 154

- Date: 2026-08-27
- Version: 0.37.0
- Summary: Keeps the Maker list stable and interactive while AI replies stream.
- Notes: A route-scoped keyed reconciler now reuses existing Maker rows, patches growing titles in place, and performs DOM operations only for real additions, removals, or ordering changes. Streaming snapshots no longer clear the list or cancel its scroll animation; a visual anchor preserves the user's current position and adjusts active animation targets and drag baselines by the same delta. Manual collapse state remains authoritative, and collapsed navigation applies the latest snapshot once reopened. Run `pnpm test`, `pnpm check`, then `pnpm build`; confirm `dist/manifest.json` is `0.37.0(154)` and its description remains unchanged.

## 153

- Date: 2026-08-26
- Version: 0.36.6
- Summary: Keeps the previous user group's loaded Makers available when the newest group expands.
- Notes: After the initial snapshot, a directly preceding group first observed with an assistant reply opens once; subsequent renders preserve manual collapse and reappearance state. ChatGPT marker grouping prefers current assistant-to-user metadata, falls back only to the same remembered assistant ID, and recovers still-connected headings from orphan by DOM identity without guessing from duplicate titles. Route changes and extension invalidation clear the association cache. Run `pnpm test`, `pnpm check`, then `pnpm build`; confirm `dist/manifest.json` is `0.36.6(153)` and its description remains unchanged.

## 152

- Date: 2026-08-26
- Version: 0.36.5
- Summary: Prevents Chapter View from controlling the underlying main tabs with navigation keys.
- Notes: The control capsule now resolves keyboard navigation through an internal state-aware helper. While the chapter modal is open, Arrow Left, Arrow Right, Home, and End return no tab target, so the active main tab and focus remain unchanged; closing the modal restores the existing wrapped navigation, while `Shift + Arrow Left/Right` continues to switch chapters outside editable fields. Run `pnpm test`, `pnpm check`, then `pnpm build`; confirm `dist/manifest.json` is `0.36.5(152)` and its description remains unchanged.

## 151

- Date: 2026-08-26
- Version: 0.36.4
- Summary: Left-aligns visible Maker titles without changing their queue placement.
- Notes: AI markers, user groups, and the floating active marker now align their visible text and internal content from the left. User group capsules remain right-aligned in the queue, while AI markers and folded stacks remain left-aligned; existing widths, padding, chevron budgets, navigation, and hover behavior are unchanged. Run `pnpm test`, `pnpm check`, then `pnpm build`; confirm `dist/manifest.json` is `0.36.4(151)` and its description remains unchanged.

## 150

- Date: 2026-08-26
- Version: 0.36.3
- Summary: Prevents Maker hover motion from replaying during streaming refreshes.
- Notes: Mutation-driven progressive renders and ChatGPT conversation refreshes temporarily suppress transitions while the Marker list is rebuilt, then restore the existing idle hover animation after the first painted frame. A generation guard prevents stale frame callbacks from restoring motion during a newer refresh; route changes and extension invalidation reset pending suppression. Run `pnpm test`, `pnpm check`, then `pnpm build`; confirm `dist/manifest.json` is `0.36.3(150)` and its description remains unchanged.

## 149

- Date: 2026-08-26
- Version: 0.36.2
- Summary: Lets historical empty Maker groups toggle when their AI reply exists.
- Notes: The unloaded-reply notice now depends on whether the ChatGPT conversation branch contains an assistant message for that user turn, rather than whether the group currently has visible Makers. Historical groups with an AI message remain expandable and collapsible even with zero Makers; only historical groups with no AI message show the notice. Run `pnpm test`, `pnpm check`, then `pnpm build`; confirm `dist/manifest.json` is `0.36.2(149)` and its description remains unchanged.

## 148

- Date: 2026-08-26
- Version: 0.36.1
- Summary: Keeps the newest user Maker group expanded while its AI markers begin streaming.
- Notes: User-group expansion now tracks every seen group key and auto-expands only a newly observed latest group, even when it has no AI markers yet. Subsequent renders preserve manual collapse state when the same group key is temporarily omitted and later returns. The latest empty group remains toggleable, while unloaded historical ChatGPT groups keep the existing notice. Run `pnpm test`, `pnpm check`, then `pnpm build`; confirm `dist/manifest.json` is `0.36.1(148)` and its description remains unchanged.

## 147

- Date: 2026-08-26
- Version: 0.36.0
- Summary: Starts progressive Maker rendering as soon as streaming output contains its first valid marker.
- Notes: Relevant DOM mutations now enter a two-state scheduler that waits for a non-empty supported Maker, then renders the latest snapshot at most once per fixed 120ms window without sliding the first deadline. Route changes and extension invalidation reset the scheduler; empty headings no longer produce placeholder Makers. Run `pnpm test`, `pnpm check`, then `pnpm build`; confirm `dist/manifest.json` is `0.36.0(147)`, reload `dist/` in Tabbit Browser, and verify Makers appear before a long response finishes while editor mutations remain ignored.

## 146

- Date: 2026-08-26
- Version: 0.35.8
- Summary: Keeps safe viewport spacing and concise Maker titles in minimized control mode.
- Notes: Minimized navigation preserves the normal viewport inset. AI, user, folded, and floating Maker titles use a 160px single-line ellipsis while full labels and interactions remain unchanged; the user Maker pill reserves its 16px horizontal padding plus 14px for a non-shrinking 8px collapse chevron and gap, and a folded group can expand to 280px so its count, remainder, and chevron remain visible. Run `pnpm test`, then `pnpm build`, reload `dist/` in Dia, and verify title truncation, complete chevrons, hover labels, navigation, and restore behavior.

## 145

- Date: 2026-08-25
- Version: 0.35.7
- Summary: Ensures Dia's drag-click suppression never blocks Maker buttons.
- Notes: Even after a completed drag, capture-phase suppression clears its state but lets Maker clicks reach their navigation handlers. Run `pnpm test`, then `pnpm build`, reload `dist/` in Dia, and verify a distant normal heading and a table Maker jump.

## 144

- Date: 2026-08-25
- Version: 0.35.6
- Summary: Keeps Maker clicks separate from marker-list dragging in Dia.
- Notes: Pressing a Maker no longer initializes list dragging, so pointer movement cannot suppress its click; list dragging remains available from blank list space. Run `pnpm test`, then `pnpm build`, reload `dist/` in Dia, and verify a distant normal heading and a table Maker jump.

## 143

- Date: 2026-08-25
- Version: 0.35.5
- Summary: Restores Maker navigation inside Dia's conversation scroll container.
- Notes: All Maker types now calculate the nearest vertical conversation container target position, reserving the fixed-header height and safety gap; without an internal container, navigation falls back to `scrollIntoView`. Run `pnpm test`, then `pnpm build`, reload `dist/` in Dia, and verify both a table Maker and a normal heading Maker in the long ChatGPT conversation.

## 142

- Date: 2026-08-25
- Version: 0.35.4
- Summary: Restores navigation for duplicate table markers after a ChatGPT table rerender.
- Notes: A matching table at the original candidate index is now preferred before unique title-and-fingerprint fallback, so repeated identical tables remain jumpable. Run `pnpm test`, then `pnpm build`, reload `dist/` in Dia, and verify the target table in the long ChatGPT conversation.

## 141

- Date: 2026-08-25
- Version: 0.35.3
- Summary: Makes table markers follow the H3 filter instead of the incorrect H2 filter.
- Notes: On the verified ChatGPT conversation, H3 was enabled while H2 was disabled, so the prior H2 classification removed all ten recognized table markers. Run `pnpm test`, then `pnpm build` and reload `dist/`.

## 140

- Date: 2026-08-25
- Version: 0.35.2
- Summary: Keeps table marker navigation valid after marker filtering rerenders the page.
- Notes: A stale table marker target is resolved again by its title, content fingerprint, and current table-candidate index before scrolling; identical duplicate tables are not selected. Run `pnpm test`, then `pnpm build` and reload `dist/`.

## 139

- Date: 2026-08-25
- Version: 0.35.1
- Summary: Fixes table marker navigation inside conversation scroll containers.
- Notes: Table markers calculate the nearest vertical conversation container's target scroll position, reserving the existing fixed-header height and a safety gap; without such a container, navigation falls back to `scrollIntoView`. Run `pnpm test`, then `pnpm build` and reload `dist/`.

## 138

- Date: 2026-08-25
- Version: 0.35.0
- Summary: Adds one navigation marker for each visible AI response table across supported platforms.
- Notes: The marker title joins the first row's non-empty cells and respects the existing H2 visibility setting; tables with fewer than two populated first-row cells are ignored. Run `pnpm test`, then `pnpm build` and reload `dist/`.

## 137

- Date: 2026-08-25
- Version: 0.34.0
- Summary: Safely formats mixed raw Markdown and preserves Unicode in Chapter View.
- Notes: Raw text now supports common blocks, inline styles, nested task lists, and mixed table cells; raw HTML and image syntax remain text. Run `pnpm test`, then `pnpm build` and reload `dist/`.

## 136

- Date: 2026-08-25
- Version: 0.33.1
- Summary: Uses a more opaque same-color surface when AI maker groups are hovered.
- Notes: The count-fold group retains its original surface when expanded and increases only its same-color background opacity on hover; individual markers, user markers, tabs, and the floating active entry are unchanged. Run `pnpm check`, then `pnpm build` and reload `dist/`.

## 135

- Date: 2026-08-25
- Version: 0.33.0
- Summary: Formats complete raw Markdown pipe tables inside Chapter View.
- Notes: Only a header, delimiter row, and equal-width data rows are converted; incomplete text remains a paragraph. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 134

- Date: 2026-08-25
- Version: 0.32.0
- Summary: Lets empty Chapter View sections jump back to their source heading.
- Notes: The action closes the modal, restores page scrolling, and synchronizes the matching navigation marker. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 133

- Date: 2026-08-25
- Version: 0.31.0
- Summary: Expands Chapter View into a richer, safe Markdown reader.
- Notes: Chapters preserve headings, deletion, nested and task lists, images, and complex tables through a strict DOM and URL allowlist. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 132

- Date: 2026-08-25
- Version: 0.30.1
- Summary: Restores the Settings panel after dismissing its update-notes dialog.
- Notes: The manual entry preserves the active Settings tab while the dialog is open. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 131

- Date: 2026-08-25
- Version: 0.30.0
- Summary: Adds a settings entry for reopening the current feature-version update notes.
- Notes: The entry sits beside the loaded version and opens the same localized notice dialog without changing read status. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 130

- Date: 2026-08-25
- Version: 0.29.4
- Summary: Limits update notices to feature-version (`0.xx`) summaries.
- Notes: Patch releases remain in `builds.md` and `changelog.md` but do not create separate notice cards or prompts. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 129

- Date: 2026-08-25
- Version: 0.29.3
- Summary: Replaces update-notice feedback text actions with mail and GitHub icons.
- Notes: The icon buttons retain localized ARIA labels and hover tooltips. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 128

- Date: 2026-08-25
- Version: 0.29.2
- Summary: Shows release notes from the newest version to the oldest.
- Notes: The three-note limit remains unchanged; only the displayed order is reversed. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 127

- Date: 2026-08-25
- Version: 0.29.1
- Summary: Refines the version-update notice title, close control, and friendly visual cues.
- Notes: The title now includes a small sparkle icon, the feedback line includes an emoji cue, and the close xmark uses centered CSS strokes. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 126

- Date: 2026-08-25
- Version: 0.29.0
- Summary: Adds localized version-update notices with direct feedback actions.
- Notes: First installs and version upgrades show up to three recent release notes. Closing the dialog records the current version locally. Every release must add its bundled note to `src/release-notes.js`. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 125

- Date: 2026-08-25
- Version: 0.28.6
- Summary: Restores Doubao user maker groups after its sent-message DOM update.
- Notes: Polaris classifies the semantic `bg-g-send-msg-bubble-bg` bubble as an internal user message while retaining legacy selectors. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 124

- Date: 2026-08-25
- Version: 0.28.5
- Summary: Shows the unloaded-reply toast whenever a ChatGPT user group has no visible AI makers.
- Notes: The notice now follows the rendered child list, so every empty ChatGPT group provides feedback on click. Run `pnpm build` and load `dist/`.

## 123

- Date: 2026-08-25
- Version: 0.28.4
- Summary: Moves the global unloaded-reply glass toast to the top center.
- Notes: The toast enters from above and remains non-interactive. Run `pnpm build` and load `dist/`.

## 122

- Date: 2026-08-25
- Version: 0.28.3
- Summary: Styles unloaded-reply notices as a global glass toast.
- Notes: The toast is bottom-centered, theme-aware, non-interactive, and uses the same blur, border, and shadow language as navigation. Run `pnpm build` and load `dist/`.

## 121

- Date: 2026-08-25
- Version: 0.28.2
- Summary: Shows a notice when a ChatGPT history user group has no mounted reply DOM.
- Notes: The notice only applies to conversation-tree groups without AI heading DOM; other empty user groups retain their existing behavior. Run `pnpm build` and load `dist/`.

## 120

- Date: 2026-08-25
- Version: 0.28.1
- Summary: Restores the blue background for user maker groups in light page themes.
- Notes: The light-theme rule now preserves user maker and hover colors while active AI makers remain black. Run `pnpm build` and load `dist/`.

## 119

- Date: 2026-08-25
- Version: 0.28.0
- Summary: Makes maker-list scrolling continuous and follows the ChatGPT page visual theme.
- Notes: Native scrolling retains trackpad momentum inside the list; the outer hit area uses requestAnimationFrame animation. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 118

- Date: 2026-08-25
- Version: 0.27.1
- Summary: Reads the active ChatGPT conversation branch for long-conversation user groups.
- Notes: Historical user groups no longer depend on mounted DOM rows; only mounted assistant headings remain jumpable. Run `pnpm test`, then `pnpm build` and load `dist/`.

## 117

- Date: 2026-08-25
- Version: 0.27.0
- Summary: Adds a configurable first-screen limit for user maker groups.
- Notes: The latest 20 user groups remain visible by default; earlier groups expand from a single control, while search always includes every matching group. Run `pnpm build` and load `dist/`.

## 116

- Date: 2026-08-25
- Version: 0.26.13
- Summary: Keeps every user-message group visible in the AI maker navigation list.
- Notes: User groups without recognized AI heading makers remain as empty, collapsible rows; run `pnpm build` and load `dist/`.

## 115

- Date: 2026-08-24
- Version: 0.26.12
- Summary: Synchronizes the packaged extension name with the product name.
- Notes: The generated manifest now uses Polaris: AI Chat Navigator — Smart Headings & Quick Jump. Run `pnpm build` and load `dist/`.

## 114

- Date: 2026-08-24
- Version: 0.26.11
- Summary: Synchronizes the build manifest version with the release record.
- Notes: Both source manifests and the generated extension manifest use 0.26.11(114); run `pnpm build` and load `dist/`.

## 113

- Date: 2026-08-24
- Version: 0.26.10
- Summary: Softens the chapter search focus treatment and caps its width.
- Notes: The focused search field uses a theme-appropriate light gray surface and does not grow beyond 360px, preserving space around the action buttons. Run `pnpm build` and load `dist/`.

## 112

- Date: 2026-08-24
- Version: 0.26.9
- Summary: Keeps chapter tabs visible when the dialog shrinks to the viewport.
- Notes: The dialog now uses the available viewport height; only the chapter body scrolls while the header, tabs and shortcut hint remain visible. Run `pnpm build` and load `dist/`.

## 111

- Date: 2026-08-24
- Version: 0.26.8
- Summary: Lets the chapter dialog header size itself to its contents.
- Notes: The header no longer has a minimum height; its search field and actions determine the rendered height. Run `pnpm build` and load `dist/`.

## 110

- Date: 2026-08-24
- Version: 0.26.7
- Summary: Fixes chapter dialog overflow and keyboard event propagation.
- Notes: The dialog uses natural content height and the overlay scrolls on short viewports; Shift+Left/Right switches only chapters. Run `pnpm build` and load `dist/`.

## 109

- Date: 2026-08-23
- Version: 0.26.6
- Summary: Refines the rating card action and hover treatment.
- Notes: The action is black and spans the full card content width; hovering the card does not apply a dark border. Run `pnpm build` and load `dist/`.

## 108

- Date: 2026-08-23
- Version: 0.26.5
- Summary: Stacks the rating card and emphasizes its action.
- Notes: The prompt appears above a prominent full-width green Rate Now action; run `pnpm build` and load `dist/`.

## 107

- Date: 2026-08-23
- Version: 0.26.4
- Summary: Adds a local 24-hour dismissal to the rating card.
- Notes: Dismissal clears on extension reinstall and does not sync across devices; run `pnpm build` and load `dist/`.

## 106

- Date: 2026-08-23
- Version: 0.26.3
- Summary: Moves the rating card below the supported-platform description.
- Notes: The rating card now appears before the settings heading and configuration items; run `pnpm build` and load `dist/`.

## 105

- Date: 2026-08-23
- Version: 0.26.2
- Summary: Replaces the full-width reset control with a localized Chrome Web Store rating card.
- Notes: Reset moves into the settings title row as a compact control; run `pnpm build` and load `dist/`.

## 104

- Date: 2026-08-23
- Version: 0.26.1
- Summary: Reorganizes settings information and adds a supported-platform overview.
- Notes: The Header retains the Polaris identity, the Footer shows version and feedback actions, and the platform overview is localized. Run `pnpm build` and load `dist/`.

## 103

- Date: 2026-08-23
- Version: 0.26.0
- Summary: Adds keyboard chapter paging and a persistent shortcut hint.
- Notes: Shift+Left/Right cycles chapters outside editable fields; run `pnpm build` and load `dist/`.

## 102

- Date: 2026-08-23
- Version: 0.25.1
- Summary: Removes the visible settings synchronization status.
- Notes: Preferences continue to use Chrome Storage Sync internally; the footer now contains only feedback actions. Run `pnpm build` and load `dist/`.

## 101

- Date: 2026-08-23
- Version: 0.25.0
- Summary: Adds semantic Markdown and table rendering to chapter content.
- Notes: Preserves safe emphasis, code, links, quotes, lists and tables from AI responses; run `pnpm build` and load `dist/`.

## 100

- Date: 2026-08-23
- Version: 0.24.16
- Summary: Limits chapter dialog content to the selected chapter.
- Notes: Switching a chapter chip replaces the body instead of showing adjacent chapter content; run `pnpm build` and load `dist/`.

## 99

- Date: 2026-08-23
- Version: 0.24.15
- Summary: Combines chapter copy actions into a dropdown menu.
- Notes: The menu offers current-chapter and full-text copying, then closes after selection; Escape closes it before closing the dialog. Run `pnpm build` and load `dist/`.

## 98

- Date: 2026-08-23
- Version: 0.24.14
- Summary: Gives the chapter modal solid black-and-white theme backgrounds.
- Notes: Light mode uses white and dark mode uses near-black, while the overlay and controls retain their hierarchy; run `pnpm build` and load `dist/`.

## 97

- Date: 2026-08-23
- Version: 0.24.13
- Summary: Reduces chapter modal mask opacity in both themes.
- Notes: The background remains distinguishable without excessively darkening the page; run `pnpm build` and load `dist/`.

## 96

- Date: 2026-08-23
- Version: 0.24.12
- Summary: Makes the chapter modal use the same glass tokens as settings.
- Notes: The modal now shares the glass background, border, shadow and blur in both themes; run `pnpm build` and load `dist/`.

## 95

- Date: 2026-08-23
- Version: 0.24.11
- Summary: Aligns selected checkbox control borders with the selected state.
- Notes: The chip and check control use the same theme-highlight border; run `pnpm build` and load `dist/`.

## 94

- Date: 2026-08-23
- Version: 0.24.10
- Summary: Unifies settings control default borders with a theme-aware gray.
- Notes: Hover, selected and keyboard-focus highlights remain unchanged; run `pnpm build` and load `dist/`.

## 93

- Date: 2026-08-23
- Version: 0.24.9
- Summary: Removes default borders from slider tracks and unchecked checkboxes.
- Notes: Selected and keyboard-focus states remain visible; run `pnpm build` and load `dist/`.

## 92

- Date: 2026-08-23
- Version: 0.24.8
- Summary: Standardizes rectangular extension controls on 24pt corners.
- Notes: Pills, markers and icon buttons remain fully rounded; run `pnpm build` and load `dist/`.

## 91

- Date: 2026-08-23
- Version: 0.24.7
- Summary: Unifies rectangular controls with large corner radii.
- Notes: Pills and icon buttons remain fully rounded; run `pnpm build` and load `dist/`.

## 90

- Date: 2026-08-23
- Version: 0.24.6
- Summary: Makes the settings panel use the same glass tokens as the Tab capsule.
- Notes: The panel keeps its 14pt radius and layout, while the background, border, shadow and blur match the top controls. Run `pnpm build` and load `dist/`.

## 89

- Date: 2026-08-23
- Version: 0.24.5
- Summary: Restores the full-width native Hero-style reset button and smooth slider dragging.
- Notes: Slider progress updates locally while dragging, then applies and syncs on release. Run `pnpm build` and load `dist/`.

## 88

- Date: 2026-08-23
- Version: 0.24.4
- Summary: Restores the native settings panel glass surface and Hero-style control states.
- Notes: Keeps the native implementation and the smaller content bundle. Run `pnpm build` and load `dist/`.

## 87

- Date: 2026-08-22
- Version: 0.24.3
- Summary: Removes the HeroUI and React runtime from the settings panel.
- Notes: Native DOM controls preserve the existing glass design, keyboard focus, syncing and feedback links. Run `pnpm build` and load `dist/`.

## 86

- Date: 2026-08-22
- Version: 0.24.2
- Summary: Renames the About tab to About&Settings.
- Notes: Chinese uses “关于与设置”; the existing configuration panel remains unchanged. Run `pnpm build` and load `dist/`.

## 85

- Date: 2026-08-22
- Version: 0.24.1
- Summary: Replaces the feedback Issue document icon with the GitHub mark.
- Notes: The link, tooltip, aria label and circular HeroUI-style button remain unchanged; run `pnpm build` and load `dist/`.

## 84

- Date: 2026-08-22
- Version: 0.24.0
- Summary: Adds About feedback actions and stabilizes Xiaohongshu Diandian user-to-AI maker mapping.
- Notes: The original marker folding behavior remains unchanged; run `pnpm build` and load `dist/`.

## 83

- Date: 2026-08-22
- Version: 0.23.0
- Summary: Aligns settings panel and maker widths with the Tab control capsule and shows full maker titles within that width.
- Notes: Long titles wrap instead of being truncated; run `pnpm build` and load `dist/`.

## 82

- Date: 2026-08-22
- Version: 0.23.0
- Summary: Rebuilds the settings panel with HeroUI React components in an isolated Shadow DOM.
- Notes: Run `pnpm build` and load `dist/`; Slider changes apply immediately and synchronize on release.

## 81

- Date: 2026-08-22
- Version: 0.22.0
- Summary: Reworks the settings panel with fixed app and sync regions, slider controls, and unified theme highlights.
- Notes: The visible app name is Polaris; the Manifest name is unchanged; the displayed version format is `0.22.0(81)`.

## 80

- Date: 2026-08-22
- Version: 0.21.0
- Summary: Adds a compact control-capsule mode.
- Notes: Hovering or focusing the capsule reveals a round minimize or maximize button. Compact mode keeps the Voyager icon and current tab title, preserves open settings, and syncs across supported sites.

## 79

- Date: 2026-08-22
- Version: 0.20.1
- Summary: Removes obsolete manual navigation offsets.
- Notes: Top gap and Right offset are removed from settings because the control capsule can be positioned directly. Maximum markers remains configurable.

## 78

- Date: 2026-08-22
- Version: 0.20.0
- Summary: Enables touchpad marker scrolling and movable navigation controls.
- Notes: Marker queues support two-finger scrolling and press-drag scrolling without accidental activation. The full control capsule can be dragged and its synchronized viewport position is restored across supported sites.

## 77

- Date: 2026-08-18
- Version: 0.19.0
- Summary: Shows a copy-success toast after Chapter View copy actions.
- Notes: Copy current chapter and copy full text display a transient toast only when clipboard write succeeds.

## 76

- Date: 2026-08-18
- Version: 0.18.5
- Summary: Replaces the Chapter View close button with a circular glass close icon.
- Notes: Keeps the close action accessible through an aria label and hover/focus states.

## 75

- Date: 2026-08-18
- Version: 0.18.4
- Summary: Hides the navigation search box when the marker queue is collapsed.
- Notes: The search box now follows the navigation expand/collapse state.

## 74

- Date: 2026-08-18
- Version: 0.18.3
- Summary: Aligns fold-card edge padding with regular text markers.
- Notes: Changes fold-card horizontal padding from 10px to 8px to match marker pills.

## 73

- Date: 2026-08-18
- Version: 0.18.2
- Summary: Adds a count bubble to the left side of each marker fold card.
- Notes: The bubble shows the number of markers stacked in that group while the card label keeps the first title and remaining count.

## 72

- Date: 2026-08-18
- Version: 0.18.1
- Summary: Changes marker folding to full groups of the configured threshold.
- Notes: Only full groups collapse, trailing markers stay visible, cards show the first title plus remaining count, and stack layers use vertical offset with bottom spacing.

## 71

- Date: 2026-08-18
- Version: 0.18.0
- Summary: Folds the first N navigation markers into an expandable stack card.
- Notes: Adds a configurable fold threshold (default 20), in-place expand/collapse with a count, and search bypasses folding.

## 70

- Date: 2026-08-18
- Version: 0.17.0
- Summary: Adds fuzzy title search to the navigation marker queue and Chapter View.
- Notes: Matches titles by Unicode-aware, case-insensitive subsequence after removing whitespace; Command/Control+F focuses the current search box.

## 69

- Date: 2026-08-18
- Version: 0.16.8
- Summary: Adds browser-language internationalization for the extension UI.
- Notes: Uses Chinese for `zh*` browser languages and English otherwise, with English as the missing-key fallback.

## 68

- Date: 2026-08-18
- Version: 0.16.7
- Summary: Speeds up control-tab switching and restores the navigation icon and chevron.
- Notes: Switching settings and navigation tabs updates only tab state; clicking the active navigation tab still re-renders to collapse or expand the marker queue.

## 67

- Date: 2026-08-18
- Version: 0.16.6
- Summary: Adds explicit settings-menu dismissal.
- Notes: Pressing Escape or clicking outside the control capsule and settings panel returns to the navigation tab.

## 66

- Date: 2026-08-18
- Version: 0.16.5
- Summary: Restores the dark glass surface for normal markers in dark mode.
- Notes: Hovered, selected, and floating active markers remain white with black text.

## 65

- Date: 2026-08-18
- Version: 0.16.4
- Summary: Fixes dark-mode marker overrides.
- Notes: Moves the dark-mode marker rules after their base styles so normal, selected, and floating active markers render with white backgrounds.

## 64

- Date: 2026-08-18
- Version: 0.16.3
- Summary: Uses a white marker surface in dark mode.
- Notes: Normal, hovered, selected, and floating active markers use white or near-white backgrounds with black text in dark mode.

## 63

- Date: 2026-08-18
- Version: 0.16.2
- Summary: Aligns selected control tabs and markers with the light and dark themes.
- Notes: Light mode uses black with white text; dark mode uses white with black text for selected tabs, markers, and the floating active marker.

## 62

- Date: 2026-08-18
- Version: 0.16.1
- Summary: Changes the selected tab in the control capsule to black.
- Notes: The black selected state applies only to the navigation, Chapter View, and settings tabs; marker highlighting is unchanged.

## 61

- Date: 2026-08-18
- Version: 0.16.0
- Summary: Consolidates navigation, Chapter View, and settings into one tabbed glass capsule.
- Notes: Adds SPA route lifecycle cleanup so the overlay is removed after leaving a supported route and rebuilt when returning.

## 60

- Date: 2026-08-17
- Version: 0.15.0
- Summary: Renames Explosion Mode to Chapter View and adds chapter/full-text copying.
- Notes: Fixes selected chapter chips being overridden by the right-rail active marker, and moves all modal actions into the content header.

## 59

- Date: 2026-08-17
- Version: 0.14.9
- Summary: Markers return to a 12pt-spaced document-order queue.
- Notes: Restores queue scrolling, the expanded wheel hit area and the floating active marker; clicking scrolls directly to its matching heading.

## 58

- Date: 2026-08-17
- Version: 0.14.8
- Summary: Markers now follow their mapped heading rows in the visible conversation.
- Notes: Replaces the scrollable queue with a DOM-positioned rail, hides off-screen headings, and keeps the legacy maximum-count preference only for backward compatibility.

## 57

- Date: 2026-08-17
- Version: 0.14.7
- Summary: Restores the marker queue and scrolls selected messages to the conversation top.
- Notes: Restores queue scrolling, floating active marker and height limit; clicking uses the containing AI message container, falling back to the heading.

## 56

- Date: 2026-08-17
- Version: 0.14.6
- Summary: Visible messages retain all of their markers.
- Notes: A marker stays eligible while its AI message is visible; its own heading DOM remains the position anchor and is clamped to the rail edge when off-screen.

## 55

- Date: 2026-08-17
- Version: 0.14.5
- Summary: Marker positions now follow their individual heading DOM targets.
- Notes: Replaces whole-message centering with the visible marker target's vertical center while retaining the message container as a layout-change observer.

## 54

- Date: 2026-08-17
- Version: 0.14.4
- Summary: Right-side markers now follow the visible AI message DOM.
- Notes: Groups markers at each message center, avoids collisions, limits dense views by the configured maximum, and updates positions on scroll and message resizing.

## 53

- Date: 2026-08-17
- Version: 0.14.3
- Summary: Markers no longer use soft drop shadows.
- Notes: Removes the shared glass shadow from regular and floating active markers while retaining their one-pixel glass border.

## 52

- Date: 2026-08-17
- Version: 0.14.2
- Summary: Navigation hover backgrounds now match the reset button hover state.
- Notes: Reuses the same shared hover fill for markers and top controls while preserving the active selection color.

## 51

- Date: 2026-08-17
- Version: 0.14.1
- Summary: Navigation control backgrounds now match the settings panel.
- Notes: Makes the inactive marker and top control backgrounds reuse the settings panel's shared glass background while preserving hover, active, and form-control surfaces.

## 50

- Date: 2026-07-06
- Version: 0.14.0
- Summary: Explosion mode now reuses marker sections across every supported platform.
- Notes: Switches section boundary detection from native DOM headings to the sorted `collectHeadings()` result so chips and adjacent reading blocks stay aligned on ChatGPT, Doubao, Kimi, Qianwen, Yuanbao, and Xiaohongshu Diandian.

## 49

- Date: 2026-07-06
- Version: 0.14.0
- Summary: Adds a full-screen explosion mode for selecting AI reply text.
- Notes: Reuses assistant container detection to collect only AI replies, opens from a control button or `Cmd/Ctrl+Shift+F`, locks background scroll, and supports copying the current text selection.

## 48

- Date: 2026-06-11
- Version: 0.13.4
- Summary: Marker tooltip text now wraps within the configured width.
- Notes: Replaces single-line ellipsis clipping with normal wrapping and long-word breaking while keeping the existing tooltip maximum width setting.

## 47

- Date: 2026-06-08
- Version: 0.13.3
- Summary: Typing in chat input no longer causes marker churn.
- Notes: Ignores mutations inside user input editors and the extension navigation root, and excludes editable input containers from assistant Markdown container collection.

## 46

- Date: 2026-06-07
- Version: 0.13.2
- Summary: Navigation controls remain visible when filters hide every marker.
- Notes: Keeps the toggle and settings controls available after marker filters produce an empty list, and restores the previous light-mode glass background variables while retaining the BoomBranch-like dark theme.

## 45

- Date: 2026-06-07
- Version: 0.13.1
- Summary: Global glass styling now follows a BoomBranch-like light and dark theme.
- Notes: Updates shared glass variables so markers, controls, settings, inputs, and tooltips use consistent translucent surfaces, subtle borders, and soft shadows across light and dark modes.

## 44

- Date: 2026-06-07
- Version: 0.13.0
- Summary: Unordered-list heading markers now have their own marker option.
- Notes: Adds a per-platform `enabledUnorderedListByPlatform` setting and `unordered-list` source type so unordered-list markers are no longer controlled by H3.

## 43

- Date: 2026-06-07
- Version: 0.12.1
- Summary: Xiaohongshu main-site AI chat now receives the Diandian content script.
- Notes: Adds `www.xiaohongshu.com` injection for SPA navigation into `/ai_chat`, keeps collection disabled on ordinary Xiaohongshu pages, and recognizes `xhs-ai-chat-page` chat containers used by the main-site Diandian page.

## 42

- Date: 2026-06-07
- Version: 0.12.0
- Summary: Xiaohongshu Diandian now supports H4 heading markers.
- Notes: Extends Diandian Markdown heading collection and marker settings to H1-H4, migrates old Diandian settings to enable H4 once, and preserves the previous limits for other platforms.

## 41

- Date: 2026-06-07
- Version: 0.11.1
- Summary: Xiaohongshu Diandian injection now covers the actual production domains.
- Notes: Adds `www.askdiandian.com` and `www.diandianlife.top` to extension matches, and includes deep research Markdown containers for Diandian pages.

## 40

- Date: 2026-06-07
- Version: 0.11.0
- Summary: Xiaohongshu Diandian and unordered list heading markers are now supported.
- Notes: Adds Diandian host injection with H1-H3 assistant Markdown markers, and recognizes clear unordered-list title items across platforms as level-3 markers.

## 39

- Date: 2026-06-07
- Version: 0.10.3
- Summary: Collapse toggle chevron now points up when expanded and down when collapsed.
- Notes: Fixes the default expanded state direction so the icon matches the "collapse all" action.

## 38

- Date: 2026-06-07
- Version: 0.10.2
- Summary: README now highlights the latest marker filtering and liquid glass features.
- Notes: Rewrites README into a concise GitHub-facing overview and updates the displayed version.

## 37

- Date: 2026-06-07
- Version: 0.10.1
- Summary: Settings menu controls now follow an Arco Design inspired style.
- Notes: Refines settings input, checkbox, reset button, spacing, text hierarchy, and hover states with Arco-like tokens while retaining the liquid glass menu shell.

## 36

- Date: 2026-06-07
- Version: 0.10.0
- Summary: Settings can filter marker heading levels per platform.
- Notes: Adds per-platform H1/H2/H3 marker type filters in the settings menu, preserves at least one enabled level, and migrates old configs with defaults.

## 35

- Date: 2026-06-07
- Version: 0.9.9
- Summary: Marker list wheel scrolling now uses the plugin maximum width as its hit area.
- Notes: Adds a non-click-blocking wheel hit test across the right-side plugin width so users can scroll the marker list without aiming directly at a marker pill.

## 34

- Date: 2026-06-05
- Version: 0.9.8
- Summary: Settings input focus and reset button strokes are removed.
- Notes: Removes the yellow focused outline from settings inputs and strips the glass outline stroke from the reset button.

## 33

- Date: 2026-06-05
- Version: 0.9.7
- Summary: Settings controls now better match the liquid glass styling.
- Notes: Removes the settings trigger outline stroke, sets settings inputs and reset button to #f5f5f5, and strengthens the settings menu glass material.

## 32

- Date: 2026-06-05
- Version: 0.9.6
- Summary: Marker list content now right-aligns with the collapse button.
- Notes: Keeps a right-side shadow buffer outside the marker content edge so marker pills align with the toggle while glass shadows remain unclipped.

## 31

- Date: 2026-06-05
- Version: 0.9.5
- Summary: Settings button hover now matches the collapse button pale blue state.
- Notes: Reuses the collapse button hover color for the settings trigger to avoid the dark liquid-glass hover.

## 30

- Date: 2026-06-05
- Version: 0.9.4
- Summary: Inactive markers now use a white glass background.
- Notes: Replaces the grey inactive marker fill with a translucent white material to better match liquid glass styling.

## 29

- Date: 2026-06-05
- Version: 0.9.3
- Summary: Settings menu and inputs now participate in the liquid glass material.
- Notes: Adds the menu panel and settings inputs to the per-element liquid glass filter pipeline.

## 28

- Date: 2026-06-05
- Version: 0.9.2
- Summary: Marker list scrolling no longer clips marker glass shadows.
- Notes: Adds a compensated shadow buffer around the marker list scroll area.

## 27

- Date: 2026-06-05
- Version: 0.9.1
- Summary: Liquid glass now follows the nikdelvin data-URL displacement filter approach.
- Notes: Generates per-element SVG displacement filters from element size and observes glass controls with ResizeObserver.

## 26

- Date: 2026-06-05
- Version: 0.9.0
- Summary: Liquid glass styling now uses a local JS-injected SVG filter enhancement.
- Notes: Adds a hidden SVG filter with turbulence, displacement, and blur, while retaining the pure CSS glass fallback and avoiding WebGL, canvas, and third-party dependencies.

## 25

- Date: 2026-06-05
- Version: 0.8.1
- Summary: Marker pills and the collapse toggle no longer show grey outline strokes.
- Notes: Keeps the glass shadow and material blur while removing the 1px border-like stroke from marker and toggle surfaces.

## 24

- Date: 2026-06-05
- Version: 0.8.0
- Summary: Markers and navigation buttons now use pure CSS glass material styling.
- Notes: Adds backdrop blur, saturation, translucent fills, and inner highlights while preserving inactive, hover, and active color semantics.

## 23

- Date: 2026-06-05
- Version: 0.7.8
- Summary: Settings reset hover state now uses marker-like pale blue contrast.
- Notes: Applies the same visible hover/focus color in dark and light menu themes.

## 22

- Date: 2026-06-05
- Version: 0.7.7
- Summary: Active marker list scrolling now persists briefly after marker clicks.
- Notes: Re-applies active marker visibility while the host page settles, without permanently fighting manual marker-list scrolling.

## 21

- Date: 2026-06-05
- Version: 0.7.6
- Summary: Inactive markers now use one consistent default grey background.
- Notes: Removes per-item opacity variation while keeping hover and active colors unchanged.

## 20

- Date: 2026-06-05
- Version: 0.7.5
- Summary: Floating active marker clicks now keep a smooth page scroll effect.
- Notes: Preserves one-click behavior by starting page scrolling before marker-list scrolling and focus updates.

## 19

- Date: 2026-06-05
- Version: 0.7.4
- Summary: Floating active marker clicks now jump the page anchor immediately with one click.
- Notes: Runs the page anchor jump before marker-list scrolling and keeps focus from scrolling the page again.

## 18

- Date: 2026-06-05
- Version: 0.7.3
- Summary: Floating active marker now returns both the marker list and the page anchor to the selected heading.
- Notes: Keeps the selected marker active while off-screen and preserves the floating marker 20pt above the visible marker list bottom.

## 17

- Date: 2026-06-05
- Version: 0.7.2
- Summary: Active marker selection now persists after click and uses the floating marker only when the selected marker leaves the screen.
- Notes: Positions the floating active marker 20pt above the visible marker list bottom.

## 16

- Date: 2026-06-05
- Version: 0.7.1
- Summary: Clicked marker highlighting now stays unique and persists while the marker list is scrolled.
- Notes: Uses internal marker keys for active matching and shows a clickable bottom floating active marker 20pt above the visible list bottom only when the active item is fully outside the browser viewport.

## 15

- Date: 2026-06-04
- Version: 0.7.0
- Summary: Marker lists now default to top-down display from below the page header.
- Notes: Removes automatic bottom scroll when headings are added.

## 14

- Date: 2026-06-04
- Version: 0.6.0
- Summary: Qianwen pages are supported with assistant body H1-H3 markers and first-video title markers.
- Notes: Adds `www.qianwen.com` and `qianwen.com` extension matches.

## 13

- Date: 2026-06-04
- Version: 0.5.0
- Summary: Kimi pages are supported with assistant body H1-H2 markers.
- Notes: Adds `www.kimi.com` and `kimi.com` extension matches while excluding Kimi share page titles from markers.

## 12

- Date: 2026-06-04
- Version: 0.4.0
- Summary: Yuanbao pages are supported with H1-H2 body markers and video big-card title markers.
- Notes: Adds `yb.tencent.com` and `yuanbao.tencent.com` extension matches.

## 11

- Date: 2026-06-04
- Version: 0.3.2
- Summary: Settings menu hover guard keeps the menu open while moving through the left-side blank area.
- Notes: Bug fix for premature menu close when moving from the settings trigger toward the settings menu.

## 7

- Date: 2026-06-03
- Version: 0.1.0
- Summary: MIT license added, changes published to GitHub, and release zip prepared.
- Notes: Release tag is `v0.1.0-build.7`.

## 6

- Date: 2026-06-03
- Version: 0.1.0
- Summary: Version/build text is placed to the right of sync status with `12pt` spacing.
- Notes: Version unchanged because no version update type was declared for this layout adjustment.

## 5

- Date: 2026-06-03
- Version: 0.1.0
- Summary: Settings menu shows the loaded extension version and build.
- Notes: The value comes from Manifest `version_name`.

## 4

- Date: 2026-06-03
- Version: 0.1.0
- Summary: Settings menu is layered above heading markers.
- Notes: Version unchanged because no version update type was declared for this overlay fix.

## 3

- Date: 2026-06-03
- Version: 0.1.0
- Summary: Sync status labels now read `同步已启用` and `同步未启用`.
- Notes: Version unchanged because no version update type was declared for this text-only change.

## 2

- Date: 2026-06-03
- Version: 0.1.0
- Summary: Settings menu shows `chrome.storage.sync` availability status.
- Notes: Green `同步已启用` means sync storage access succeeded; grey `同步未启用` means unavailable or failed.

## 1

- Date: 2026-06-03
- Version: 0.1.0
- Summary: Polaris for Web now persists front-end settings through `chrome.storage.sync`.
- Notes: Reload the unpacked extension in each browser after pulling this code build.
