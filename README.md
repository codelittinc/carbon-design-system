# CarbonOS Design System

**"Refined Carbon"** — the shared React component library and design language behind Carbon Backbone.

Dark-mode-first, data-dense but breathable, with a warm amber accent over carbon blacks and
monospace numerals for accounting alignment. Documented and developed in **Storybook**.

## Quick start

```bash
pnpm install
pnpm dev          # Storybook at http://localhost:6006
pnpm build        # Static Storybook into ./storybook-static
pnpm typecheck    # Type-check the package
```

## What's inside

```
src/
├── styles/theme.css        # Design tokens — the single source of truth (Tailwind v4 @theme)
├── lib/                     # cn() class merge + money/date formatters
├── components/ui/           # Components + their *.stories.tsx
├── stories/
│   ├── Introduction.mdx
│   └── foundations/         # Colors · Typography · Spacing · Radius
└── index.ts                 # Public barrel export
```

## Stack

- **React 19** + **TypeScript**
- **Tailwind CSS v4** (`@theme` tokens, no `tailwind.config`)
- **Radix UI** primitives
- **class-variance-authority** for variants
- **Storybook 8** (react-vite) with autodocs + a11y addon

## Theming (dark & light)

Dark-mode-first, with a light theme. Toggle modes from the **Theme** switch in the Storybook
toolbar. In an app, dark is the default; add the `.light` class to a root element to switch:

```html
<html class="light"> ... </html>
```

Only the semantic tokens (surfaces, text, borders, accent, and the adaptive
`accent`/`success`/`error`/`info` text colors) remap — the raw palette stays fixed. Components
reference semantic tokens, so they adapt with no code changes. See the Theming block in
[`src/styles/theme.css`](src/styles/theme.css).

### Semantic color tokens components depend on

Components never emit fixed palette utilities (`text-amber-400`, `bg-green-500/15`, …) — those
do not adapt when the theme flips and fail WCAG AA on light surfaces. Instead they use the
semantic tokens below. **If you supply your own theme instead of importing
`@codelittinc/carbon-design-system/styles`, you must define every `--color-*` variable here**
(with light/dark values), or the compiled components render with no color:

| Token (utility) | CSS variable | Role |
|-----------------|--------------|------|
| `text-accent-text` | `--color-accent-text` | Accent text/number, readable on the surface |
| `bg-accent` · `border-accent` · `ring-accent` | `--color-accent` | Solid accent fills, active borders, focus rings |
| `bg-accent-hover` | `--color-accent-hover` | Accent hover state |
| `bg-accent-muted` | `--color-accent-muted` | Soft accent fill (badge, selected row, count pill) |
| `text-success-text` · `text-error-text` · `text-info-text` | `--color-{success,error,info}-text` | Adaptive status text |
| `bg-success-soft` · `bg-error-soft` · `bg-info-soft` | `--color-{success,error,info}-soft` | Soft status fills (badges, toasts) |
| `border-success-border` · `border-error-border` | `--color-{success,error}-border` | Status borders (toasts) |
| `bg-error-solid` · `text-error-foreground` | `--color-error-solid` · `--color-error-foreground` | The destructive button's fill and its text (fixed in both themes, like the status colours) |

Each token pair (soft fill + text) is tuned to clear WCAG AA (≥4.5:1) in **both** themes. The
raw `carbon-*` foundation scale and the amber accent ramp stay fixed by design; the
theme-independent `public`/`vendor` variants of the address inputs intentionally pin their color
scheme: `public` is always dark and `vendor` always light. They do it with these same tokens,
scoped by the `dark` / `light` class on the field, and write out only the vendor portal's emerald
brand accent, which has no token.

## Internationalization (English & Spanish)

Story example copy is bilingual — **English** and **Spanish** are the only supported languages.
Flip every story with the **Language** toggle (🌐) in the Storybook toolbar.

Built on [react-i18next](https://react.i18next.com/). The shared instance lives in
[`src/i18n/index.ts`](src/i18n/index.ts); each story registers its own namespace via
`i18n.addResourceBundle("en" | "es", "<component>", { … })` and renders with
`useTranslation("<component>")`. Because components are presentational, i18n applies only to
example copy — status codes, amounts, and names are left as data.

## Foundations (design tokens)

All tokens live in [`src/styles/theme.css`](src/styles/theme.css) and generate the Tailwind
utilities used throughout the components — there are no hard-coded hex values in component code.

| Token group | Examples |
|-------------|----------|
| **Colors** | `carbon-50…950`, `amber-300…900`, `success`/`error`/`warning`/`info`, semantic `surface`/`text-*`/`border`, adaptive `accent-*`/`*-text`/`*-soft`/`*-border` (see [Theming](#theming-dark--light)) |
| **Typography** | `font-display` (Inter), `font-body` (Inter), `font-mono` (JetBrains Mono), `.tabular-nums` |
| **Spacing** | tightened scale `px → 20` (1px → 80px) |
| **Radius** | `sm` 4px · `md` 6px · `lg` 8px · `xl` 12px |

### Colours as plain values

A PDF renderer, an HTML email or a site without Tailwind cannot read a CSS variable. Take the
value from the design system instead of copying a hex:

```ts
import { colorTokens } from "@codelittinc/carbon-design-system/tokens";

colorTokens.light["text-primary"]; // "#18181b"
colorTokens.dark.accent;           // "#f59e0b"
```

`colorTokens.dark` / `colorTokens.light` hold every `--color-*` token with its `var()` references
resolved. Every value is `#rrggbb`, or `rgba(r, g, b, a)` for the two translucent table
inks, which react-pdf and email clients read. The file is generated from `theme.css` (`pnpm tokens:generate`; `build:lib` runs it), so
`theme.css` stays the one source. In a browser app keep using the utilities, which follow a theme
switch; these values do not.

## Installation

Published to **GitHub Packages** under the `@codelittinc` scope. Point the scope
at the GitHub registry (once per consuming project) in an `.npmrc`:

```
@codelittinc:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

`GITHUB_TOKEN` needs the `read:packages` scope. Then:

```sh
pnpm add @codelittinc/carbon-design-system
```

## Usage in an app

```ts
import "@codelittinc/carbon-design-system/styles";
import { Button, Badge, DataTable, useToast } from "@codelittinc/carbon-design-system";
```

> **Tailwind consumers:** the components ship pre-built with literal utility
> class names, so add the package to your Tailwind sources so those classes are
> generated — in Tailwind v4: `@source "../node_modules/@codelittinc/carbon-design-system/dist";`

## Components

Identity: Avatar (a person) · Monogram (a third-party tool or a non-app record) · ProductMark (a Carbon app's own brand)
Forms: Button · Input · Textarea · Checkbox · Switch · Select · MoneyInput · SearchSelect · AddressAutocomplete
Overlays: Dialog · AlertDialog · DropdownMenu · Sheet · Popover · Tooltip · CommandPalette · Toast · FileViewer
Data display: Badge · StatusBadge · DataTable · Tabs · Progress · Skeleton · Separator · ScrollArea · EmptyState · PageHeader · Card / CardHeader · Swatch
Navigation: Breadcrumb · Pagination · TextLink · AppLauncher · AppSidebar · AccountMenu
Confirmation: `useConfirm()` + `ConfirmProvider` (an `AlertDialog` that resolves to the answer)

### Icons

The icons the components draw with are exported from the package with an `Icon` suffix, so an
app needs neither `lucide-react` nor hand-drawn SVGs:

```tsx
import { Button, SearchIcon, TrashIcon } from "@codelittinc/carbon-design-system";

<Button variant="ghost" size="icon" aria-label="Delete"><TrashIcon size={14} /></Button>
```

The set is short and curated, so an app ships these icons rather than all of lucide. They come
from the package's single bundle, so unimported ones are dropped only if your bundler tree-shakes
re-exports (a Next client boundary may keep the whole list). They render `aria-hidden`: name the
control around an icon-only button. The list lives in
[`src/components/ui/icons.ts`](src/components/ui/icons.ts); add an icon there rather than
importing `lucide-react` in the app.

### Avatar, Monogram or ProductMark

- A person: `Avatar` (a circle).
- A third-party tool, or a Carbon record that is not an app (a product, a tool): `Monogram` (a rounded square).
- A Carbon app's own brand: `ProductMark` (a solid accent square and the app's name).

Never add `rounded-full` to a Monogram to make it a person.

An Avatar is decorative and hidden from screen readers. Show the name beside it, or put it in the
label of the `Button` around it. For the account menu in an app header, use `AccountMenu`, which
draws the Avatar and opens on hover and keyboard focus:

```tsx
import {
  AccountMenu, AccountMenuItem, AccountMenuSeparator, AccountMenuThemeItem,
} from "@codelittinc/carbon-design-system";

<AccountMenu name={name} email={email} src={imageUrl}
  link={<Link href="/profile" />} active={pathname === "/profile"}>
  <AccountMenuItem asChild><Link href="/profile">Profile</Link></AccountMenuItem>
  <AccountMenuThemeItem />
  <AccountMenuSeparator />
  <AccountMenuItem onClick={signOut}>Sign out</AccountMenuItem>
</AccountMenu>
```

`link` (your router's link, passed empty) makes the avatar a link to the account page: a click
follows it, and hover, focus, Space or ArrowDown open the menu. Leave it out and a click opens the
menu. `AccountMenuThemeItem` replaces a `ThemeToggle` in the header. `showName` puts the name beside
the avatar. For a menu that opens only on click, the `DropdownMenu` recipe still works: put
`<Avatar size="xs" … />` in a `<Button variant="ghost" size="icon" className="rounded-full"
aria-label={`Account: ${email}`}>` as its trigger.

While "viewing as" someone, pass `src={null}` and `className="ring-2 ring-info"`. The ring is color
only, so put "viewing as" in the label too (`aria-label="Account: x, viewing as y"`), not only in the
ring.

### FileViewer

A file in a dialog over the page: PDF, Word (`.docx`), CSV, PNG/JPEG/GIF/BMP/WebP/AVIF images
and plain text. Wrap any trigger, or pass `open` / `onOpenChange`:

```tsx
import { Button, FileViewer } from "@codelittinc/carbon-design-system";

<FileViewer url={file.url} filename={file.filename} contentType={file.contentType}>
  <Button type="button" variant="ghost" aria-label={`Preview ${file.filename}`}>Preview</Button>
</FileViewer>
```

`contentType` decides the renderer when given; otherwise the response's `Content-Type` does. The
extension is read only when the type is `application/octet-stream` or missing (and a `.csv` sent
as `vnd.ms-excel` or `text/plain` is still a CSV). `docx-preview` and `papaparse` load the first time a DOCX or a CSV
opens, so pages that never open one don't ship them.

Legacy `.doc`, a `.docx` the browser can't lay out, and every other type show what
`loadFallback` returns, or a Download when there is no callback or it returns nothing. Return
`{ text, note? }` or `{ html }` (sanitised again by the viewer):

```tsx
const loadFallback: FileViewerFallback = async ({ reason, url, signal }) => {
  // reason: "doc" | "render-failed" | "unsupported"
  const res = await fetch(`${url}?extract=1`, { signal });
  if (!res.ok) return null;
  const { text } = await res.json();
  return { text, note: "Formatting isn't shown for Word 97–2003 files." };
};
```

What the app must provide:

- **PDFs are framed.** The viewer puts `url` in an iframe, so that route must allow same-origin
  framing: `X-Frame-Options: SAMEORIGIN` or `Content-Security-Policy: frame-ancestors 'self'`.
  Without it the browser shows "refused to connect" inside the dialog.
- **Download saves under `filename` only for same-origin URLs.** Browsers ignore `download` across
  origins, and the availability check (a `fetch` with the page's credentials) needs CORS there.
- **DOCX needs `img-src data:` and `style-src 'unsafe-inline'`** in a CSP, for the document's
  images and the styles docx-preview injects. The document renders in a shadow root, so those
  styles reach the document only, never the app page, and a containment wrapper keeps it
  below the dialog's header. Embedded fonts are not loaded; text uses
  the font families the document names.
- **Serve untrusted files with `X-Content-Type-Options: nosniff`, and never as `text/html`.**
  Who may open a file is the file route's own check: the viewer adds no authorization.

### Select with an empty choice

A `SelectItem` may have `value=""`, for "All" or "None", with no `"__all__"` sentinel:
`value` and `onValueChange` see `""`, and a form submits `""`. Without such an item, `""` still
shows the placeholder.

> These components were ported from the Carbon Backbone web app as the starting point for a
> shared library. The originals remain in the app; this repository is the canonical home going
> forward.


### Server-backed address suggestions

`AddressCombobox` keeps its existing Google/structured-address behavior by default. Pass
`fetchSuggestions` to use your own API without loading Google scripts or a browser API key:

```tsx
<AddressCombobox
  value={address}
  onChange={setAddress}
  fetchSuggestions={fetchSuggestions}
  onSelect={formattedAddress => lookupDistance(formattedAddress)}
  onStatusChange={setAddressStatus}
/>
```

The provider receives `(query, { signal })` and returns `{ id, address, secondaryText? }[]`.
Keep its function identity stable (for example, with `useCallback`). Searches require three
characters, debounce for 250 ms, and time out after ten seconds. Superseded requests abort;
manual entry and Retry remain available. `showStatus={false}` lets the host present one shared
status message; `attribution` supplies a custom provider's attribution footer. Provider results
are formatted strings; `onAddressSelect` remains specific to the default Google mode.

## A shared CarbonOS sign-in page

`SignInPage` is the front door for any CarbonOS app. The CarbonOS brand, responsive
single-column layout, theme tokens, and sign-in states live in this library. An
app supplies its name and connects `onSignIn` to its authentication SDK. There is
no Clerk or Next.js dependency, no environment configuration, and no session or
redirect logic in the component.

```tsx
import {
  SignInPage,
  ThemeProvider,
} from "@codelittinc/carbon-design-system";
import "@codelittinc/carbon-design-system/styles";

// Inside your client-side auth adapter:
<ThemeProvider>
  <SignInPage
    appName="Gatekeeper"
    onSignIn={startGoogleSignIn}
    status={pending ? "pending" : "ready"}
    error={signInError}
  >
    <div id="clerk-captcha" />
  </SignInPage>
</ThemeProvider>
```

Reuse an existing `ThemeProvider` instead of nesting another. `showThemeToggle={false}`
lets a host such as Storybook own the theme without a provider. Load the normal
`/styles` entry and ensure your Tailwind source configuration scans the package's
`dist` directory, as for every other component in this library.

`status` is `ready`, `loading` (SDK initialization), `pending` (authentication in
progress), or `unavailable` (no action; the page asks the person to refresh and links
`supportHref` to create a support ticket). The app owns that state, catches SDK
errors, and supplies a safe user-facing `error`. Pending/loading disable the
button; errors are announced and allow retry when ready. Every CarbonOS app shows
the same words: the only app-specific text is `appName`, so leave `copy` unset.
`copy` exists for localization, not for per-app wording. `children` is the provider challenge
or continuation slot. Storybook includes CarbonOS, Gatekeeper, Reimbursements,
mobile, retry, unavailable, loading, and theme-control examples, in English and Spanish.

Keep OAuth callbacks, MFA, session tasks, sign-up completion, and authorization in
the app. This component changes no access policy and does not remove branding
from any authentication provider's own hosted pages. Sharing the component does
not create a central sign-in hostname: each project renders it on its own route.

## A shared CarbonOS sign-out page

`SignOutPage` uses the same presentation as `SignInPage`. It asks for explicit
confirmation and never signs out on mount. Reuse your existing `ThemeProvider`,
load `/styles`, and keep Tailwind scanning this package's `dist` directory.

```tsx
import { SignOutPage } from "@codelittinc/carbon-design-system";

<SignOutPage
  appName="Hirelitt"
  onSignOut={endSession}
  onCancel={returnToApp}
  onSignIn={returnToSignIn}
  status={signedOut ? "signed-out" : pending ? "pending" : "ready"}
  error={signOutError}
/>
```

The app reads the session, catches SDK failures and performs navigation. Only set
`signed-out` after confirming that no session remains. `loading` and `pending`
disable confirmation and cancellation; `unavailable` removes confirmation but
allows cancellation. Use `copy` to translate visible strings (including
`signedOutTitle`, `signedOutDescription`, `signIn` and `cancel`).

## Hosted Storybook authentication

The hosted documentation uses the same Clerk application as Gatekeeper. Its
Gatekeeper product is **Design System**, access key `design-system`, with one
role: `standard` (displayed as **Standard** and set as the default level).
Only a confirmed grant with that role opens the documentation. People are given
access in Gatekeeper; creating the product does not give anybody access.

`pnpm build` builds Storybook and its CarbonOS sign-in/sign-out screens;
`pnpm start` serves them through Express. Set `CLERK_PUBLISHABLE_KEY`,
`CLERK_SECRET_KEY`, `APP_ORIGIN`, and `GATEKEEPER_URL` at runtime (see
`.env.example`). These hosting credentials are never compiled into the component
library or the Docker build. Gatekeeper's `API_AUTHORIZED_PARTIES` must include
the exact `APP_ORIGIN`. The production origin is
`https://design-system.carbonresidential.com`.

The server validates the Clerk session and verified primary email, then forwards
that person's session token to `GET /api/me?app=design-system`. Gatekeeper remains
the source of access; no local allowlist, shared API key, or authorization cache
is used. Missing configuration, failed lookups, unknown roles, and revoked or
unconfirmed grants all deny access. Storybook pages, iframes, JSON indexes,
bundles and example files use the same gate and are served with `private,
no-store`. The auth UI and `/healthz` are public; the latter contains no user data.

The Storybook toolbar has a **Sign out** link and keeps the Clerk session fresh.
`pnpm dev` remains the local Storybook authoring server and should not be used as
a production start command. Basic Auth environment variables are no longer used.

Run `pnpm test:auth` for the HTTP authorization and failure-path checks, and
`pnpm exec tsc --noEmit -p auth/tsconfig.json` to check the hosting UI.
