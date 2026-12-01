/**
 * CarbonOS Design System — server-safe entry point.
 *
 *   import { cn, formatMoney } from "@codelittinc/carbon-design-system/utils";
 *
 * Everything here is a pure function: no React, no hooks, no browser globals.
 * That is the whole point of this file existing separately from `src/index.ts`.
 *
 * The package root is one bundle marked `"use client"`, because almost all of it
 * is React client components. An RSC bundler applies that directive to every
 * export in the module, including plain functions — so a *server* component that
 * imported `cn` from the root got a client reference back, and calling it threw
 * at request time:
 *
 *   Error: Attempted to call cn() from the server but cn is on the client.
 *
 * Nothing catches that earlier: types resolve, the bundle builds, and the page
 * only fails when it actually renders. (It cost a 500 on a signed-in admin page
 * in player-scoreboard-v2 to find.) This entry has no directive, so these
 * helpers can be called from server components, client components, and plain
 * Node alike.
 *
 * These same helpers stay exported from the package root as well, so existing
 * client-side imports keep working — this is additive.
 *
 * **Only add pure functions here.** Anything that touches React, `window`, or
 * `document` belongs in the root entry. `tsup.config.ts` asserts that this
 * bundle never gains the `"use client"` directive.
 */

export { cn } from "./lib/cn";
export { formatMoney, formatDate, formatPeriodLabel } from "./lib/format";
/** The letters `Avatar` shows, for a server component that needs them too. */
export { deriveAvatarInitials } from "./components/ui/avatar-initials";

/**
 * The rich-text helpers belong here more than anything else does. Stored rich
 * text is rendered by whatever draws the page, which is usually a server
 * component, and `sanitizeRichText` has to run there — it is the last thing
 * between the database and `dangerouslySetInnerHTML`. Imported from the package
 * root it would come back as a client reference and throw at request time.
 */
export {
  RICH_TEXT_TAGS,
  RICH_TEXT_EXTENDED_TAGS,
  RICH_TEXT_IMAGE_TAGS,
  RICH_TEXT_TABLE_TAGS,
  MAX_TABLE_SPAN,
  safeTableSpan,
  isRichTextEmpty,
  richTextTags,
  safeHref,
  sanitizeRichText,
  IMAGE_ALIGNMENTS,
  imageAlignmentAttributes,
  safeImageAlignment,
  type ImageAlignment,
  type RichTextFormatting,
  type RichTextSanitizeOptions,
} from "./lib/rich-text";
export { RICH_TEXT_PROSE, RICH_TEXT_TABLE_PROSE } from "./lib/rich-text-prose";
export {
  isAllowedEditorHref,
  linkHrefErrorMessage,
  normalizeLinkHref,
  type LinkHrefOptions,
  type LinkHrefReason,
  type LinkHrefResult,
} from "./lib/link-href";

/**
 * Pure, and wanted on the server: a server component that colors a project's
 * row or legend swatch needs the same id → color answer the client chips use.
 */
export {
  CATEGORICAL_PALETTE,
  NEUTRAL_CATEGORICAL_COLOR,
  OVERFLOW_SEGMENT_COLOR,
  MAX_CHIP_SEGMENTS,
  getCategoricalColor,
  getCategoricalSegments,
  type CategoricalSegment,
} from "./lib/categorical-colors";

/**
 * Pure string builder, and needed on the server: a Next.js root layout (a
 * server component) puts `themeScript()` into <head>. Imported from the package
 * root it came back as a client reference and broke the build. `ThemeProvider`
 * and `ThemeToggle` stay in the root entry.
 */
export {
  THEME_SCRIPT,
  themeScript,
  type Theme,
  type ThemeScriptOptions,
} from "./lib/theme-script";
