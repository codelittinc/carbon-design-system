import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// src/lib/cn.ts
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// src/lib/calendar.ts
function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
function parseDateKey(key2) {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/.exec(key2);
  if (!match) return null;
  const date = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return date.month >= 1 && date.month <= 12 && date.day >= 1 && date.day <= daysInMonth(date.year, date.month) ? date : null;
}
function formatCalendarDate(date, options) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(
    new Date(Date.UTC(date.year, date.month - 1, date.day))
  );
}
function formatDateKey(key2, options) {
  const date = parseDateKey(key2);
  return date ? formatCalendarDate(date, options) : key2;
}

// src/lib/format.ts
function formatAmount(value, { symbol = true } = {}) {
  if (typeof value === "number") {
    const abs2 = Math.abs(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    const body2 = symbol ? `$${abs2}` : abs2;
    return value < 0 ? `(${body2})` : body2;
  }
  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(value.trim());
  if (!match || !(match[2] || match[3])) return symbol ? "$0.00" : "0.00";
  const exponent = Number(match[4] || "0");
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 1e3) return symbol ? "$0.00" : "0.00";
  const digits = (match[2] || "0") + (match[3] || "");
  const point = (match[2] || "0").length + exponent;
  const whole = point > 0 ? digits.slice(0, point).padEnd(point, "0") : "0";
  const fraction = point < 0 ? "0".repeat(-point) + digits : digits.slice(point);
  let cents = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  if ((fraction[2] || "0") >= "5") cents += 1n;
  const integer = (cents / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const abs = `${integer}.${(cents % 100n).toString().padStart(2, "0")}`;
  const body = symbol ? `$${abs}` : abs;
  return match[1] === "-" && cents !== 0n ? `(${body})` : body;
}
function formatMoney(value) {
  if (value == null || value === "" || typeof value === "number" && isNaN(value)) return "$0.00";
  return formatAmount(value);
}
var DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
function formatDate(iso) {
  if (!iso) return "\u2014";
  const options = { month: "short", day: "numeric", year: "numeric" };
  if (DATE_ONLY.test(iso)) return formatDateKey(iso, options);
  return new Date(iso).toLocaleDateString("en-US", options);
}
function shortMonthName(month) {
  return formatCalendarDate({ year: 2e3, month, day: 1 }, { month: "short" });
}
function formatPeriodLabel(month, year) {
  return `${shortMonthName(month)} ${year}`;
}

// src/components/ui/avatar-initials.ts
var NON_LETTER = /[^\p{L}\p{M}]/gu;
var LEADING_JUNK = /^[\p{M}\p{Lm}]+/u;
var WHITESPACE = /\s+/u;
var EMAIL_SPLIT = /[._-]+/;
var ASIDES = /<[^>]*>|\([^)]*\)/gu;
var SUFFIX = /^(jr|sr|ii|iii|iv|phd|md|mba|cpa|rn|dds|esq)$/iu;
var TITLE = /^(dr|dra|mr|mrs|ms|mx|miss|prof|rev|sir|dame|sr|sra|srta)$/iu;
var key = (word) => word.replace(/[^\p{L}\p{N}]/gu, "");
var FIRST_CHARACTER = /^\P{M}\p{M}*/u;
var TRAILING_VIRAMA = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]+$/u;
function firstGrapheme(text) {
  return (text.match(FIRST_CHARACTER)?.[0] ?? "").replace(TRAILING_VIRAMA, "");
}
function initial(word) {
  const letter = firstGrapheme(word);
  const upper = letter.toUpperCase().normalize("NFC");
  if (/[\u1C90-\u1CBF]/u.test(upper)) return letter;
  return firstGrapheme(upper) === upper ? upper : letter;
}
function fromWords(words) {
  const kept = words.filter((word) => key(word).length > 0 && !/^\p{N}/u.test(key(word)) && !word.includes("@"));
  while (kept.length > 2 && SUFFIX.test(key(kept[kept.length - 1]))) kept.pop();
  while (kept.length > 1 && TITLE.test(key(kept[0]))) kept.shift();
  const letters = kept.map((word) => word.replace(NON_LETTER, "").replace(LEADING_JUNK, "")).filter((word) => word.length > 0);
  if (letters.length === 0) return "";
  if (letters.length === 1) return initial(letters[0]);
  return initial(letters[0]) + initial(letters[letters.length - 1]);
}
function fromEmail(email) {
  const trimmed = email.replace(/^[<@]+/u, "");
  const at = trimmed.lastIndexOf("@");
  const local = (at === -1 ? trimmed : trimmed.slice(0, at)).split("+")[0];
  return fromWords(local.split(EMAIL_SPLIT));
}
function deriveAvatarInitials(name, email) {
  const raw = (name ?? "").normalize("NFC");
  const cleanName = raw.replace(ASIDES, " ").split(",")[0].trim();
  const bracketed = /<([^>]*@[^>]*)>/u.exec(raw)?.[1] ?? "";
  const cleanEmail = (email ?? "").normalize("NFC").trim();
  const looksLikeEmail = cleanName.includes("@") && !/\s/u.test(cleanName);
  const fromName = looksLikeEmail ? fromEmail(cleanName) : fromWords(cleanName.split(WHITESPACE));
  const reversed = raw.includes(",") && fromName.length === 1 ? fromEmail(cleanEmail) : "";
  return (reversed.length > 1 ? reversed : fromName) || fromEmail(bracketed) || fromEmail(cleanEmail);
}

// src/lib/rich-text.ts
var TAG_ALIASES = {
  p: "p",
  div: "p",
  br: "br",
  b: "strong",
  strong: "strong",
  i: "em",
  em: "em",
  u: "u",
  s: "s",
  strike: "s",
  del: "s",
  ul: "ul",
  ol: "ol",
  li: "li",
  a: "a"
};
var RICH_TEXT_TAGS = ["p", "br", "strong", "em", "u", "s", "ul", "ol", "li", "a"];
var RICH_TEXT_EXTENDED_TAGS = [
  ...RICH_TEXT_TAGS,
  "h1",
  "h2",
  "h3",
  "blockquote",
  "code",
  "pre"
];
var RICH_TEXT_IMAGE_TAGS = ["img"];
var RICH_TEXT_TABLE_TAGS = ["table", "thead", "tbody", "tr", "th", "td"];
function richTextTags(options = {}) {
  return [
    ...options.formatting === "extended" ? RICH_TEXT_EXTENDED_TAGS : RICH_TEXT_TAGS,
    ...options.images ? RICH_TEXT_IMAGE_TAGS : [],
    ...options.tables ? RICH_TEXT_TABLE_TAGS : []
  ];
}
var EXTENDED_ALIASES = {
  h1: "h1",
  h2: "h2",
  h3: "h3",
  h4: "p",
  h5: "p",
  h6: "p",
  blockquote: "blockquote",
  code: "code",
  pre: "pre"
};
var TABLE_ALIASES = {
  table: "table",
  thead: "thead",
  tbody: "tbody",
  tfoot: "tbody",
  tr: "tr",
  th: "th",
  td: "td"
};
var VOID_TAGS = /* @__PURE__ */ new Set(["br", "img"]);
var KEEP_EMPTY = /* @__PURE__ */ new Set(["td", "th"]);
function grammarFor(options) {
  const extended = options?.formatting === "extended";
  if (!extended && !options?.images && !options?.tables) return DEFAULT_GRAMMAR;
  const aliases = {
    ...TAG_ALIASES,
    ...extended ? EXTENDED_ALIASES : {},
    ...options?.images ? { img: "img" } : {},
    ...options?.tables ? TABLE_ALIASES : {}
  };
  const collapsible = richTextTags(options).filter((tag) => !VOID_TAGS.has(tag) && !KEEP_EMPTY.has(tag));
  return { aliases, empty: emptyElement(collapsible) };
}
function emptyElement(tags) {
  return new RegExp(`<(${tags.join("|")})\\b[^>]*><\\/\\1>`, "g");
}
var DEFAULT_GRAMMAR = {
  aliases: TAG_ALIASES,
  empty: emptyElement(RICH_TEXT_TAGS.filter((tag) => !VOID_TAGS.has(tag)))
};
var DROP_CONTENT = /* @__PURE__ */ new Set([
  "script",
  "style",
  "iframe",
  "noscript",
  "svg",
  "math",
  "template",
  "object",
  "embed",
  "head",
  "title",
  "textarea"
]);
var SAFE_SCHEMES = ["http:", "https:", "mailto:"];
var NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\xA0",
  // Here for one reason: it is the entity used to hide a scheme, as in
  // `javascript&colon;alert(1)`. safeHref compares against decoded text, so it
  // has to be decoded to be caught.
  colon: ":"
};
function decodeEntities(input) {
  return input.replace(/&(#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);?/g, (match, body) => {
    if (body.startsWith("#")) {
      const isHex = body[1] === "x" || body[1] === "X";
      const code = parseInt(isHex ? body.slice(2) : body.slice(1), isHex ? 16 : 10);
      if (!Number.isFinite(code) || code <= 0 || code > 1114111) return match;
      if (code >= 55296 && code <= 57343) return match;
      return String.fromCodePoint(code);
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}
function escapeText(text) {
  return decodeEntities(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\u00a0/g, "&#160;");
}
function escapeAttribute(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function safeHref(raw) {
  const cleaned = decodeEntities(raw).replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (cleaned === "") return null;
  const scheme = cleaned.slice(0, cleaned.indexOf(":") + 1).toLowerCase();
  if (!SAFE_SCHEMES.includes(scheme)) return null;
  return cleaned.replace(/ /g, "%20");
}
function safeRootRelativeUrl(raw) {
  const cleaned = decodeEntities(raw).replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!/^\/(?![/\\])/.test(cleaned) || cleaned.includes("\\")) return null;
  return cleaned.replace(/ /g, "%20");
}
function safeImageSrc(raw) {
  const src = safeHref(raw);
  return src !== null && /^https?:/i.test(src) ? src : null;
}
var IMAGE_ALIGNMENTS = ["left", "center", "right", "left-wrap"];
function safeImageAlignment(raw) {
  return IMAGE_ALIGNMENTS.includes(raw) ? raw : null;
}
function imageAlignmentAttributes(raw) {
  const align = safeImageAlignment(raw);
  if (align === null) return {};
  if (align === "left-wrap") return { "data-align": align, style: "display: block; float: left; margin: 0 12px 8px 0;" };
  const left = align === "left" ? "0" : "auto";
  const right = align === "right" ? "0" : "auto";
  return { "data-align": align, style: `display: block; margin-left: ${left}; margin-right: ${right};` };
}
var MAX_IMAGE_WIDTH = 4096;
function safeImageWidth(raw) {
  const text = typeof raw === "number" ? String(raw) : typeof raw === "string" ? raw.trim() : "";
  if (!/^\d{1,4}$/.test(text)) return null;
  const width = Number(text);
  return width >= 1 && width <= MAX_IMAGE_WIDTH ? width : null;
}
var MAX_TABLE_SPAN = 50;
function safeTableSpan(raw) {
  const text = typeof raw === "number" ? String(raw) : typeof raw === "string" ? raw.trim() : "";
  if (!/^\d{1,3}$/.test(text)) return null;
  const span = Number(text);
  return span >= 1 && span <= MAX_TABLE_SPAN ? span : null;
}
function readTag(html, from) {
  const attrs = {};
  let i = from;
  let selfClosing = false;
  while (i < html.length) {
    while (i < html.length && /\s/.test(html[i])) i++;
    if (i >= html.length) break;
    if (html[i] === ">") {
      i++;
      break;
    }
    if (html[i] === "/" && html[i + 1] === ">") {
      selfClosing = true;
      i += 2;
      break;
    }
    if (html[i] === "<") break;
    if (html[i] === "/") {
      i++;
      continue;
    }
    const nameStart = i;
    while (i < html.length && !/[\s=>/]/.test(html[i])) i++;
    const name = html.slice(nameStart, i).toLowerCase();
    while (i < html.length && /\s/.test(html[i])) i++;
    let value = "";
    if (html[i] === "=") {
      i++;
      while (i < html.length && /\s/.test(html[i])) i++;
      const quote = html[i];
      if (quote === '"' || quote === "'") {
        i++;
        const valueStart = i;
        while (i < html.length && html[i] !== quote) i++;
        value = html.slice(valueStart, i);
        i++;
      } else {
        const valueStart = i;
        while (i < html.length && !/[\s>]/.test(html[i])) i++;
        value = html.slice(valueStart, i);
      }
    }
    if (name !== "") attrs[name] = value;
  }
  return { attrs, end: i, selfClosing };
}
function skipContent(html, from, name) {
  const pattern = new RegExp(`</${name}`, "i");
  const match = pattern.exec(html.slice(from));
  if (!match) return html.length;
  const gt = html.indexOf(">", from + match.index);
  return gt === -1 ? html.length : gt + 1;
}
function sanitizeRichText(html, options) {
  if (!html) return "";
  const { aliases, empty } = grammarFor(options);
  const out = [];
  const stack = [];
  let i = 0;
  const innermost = (names) => {
    for (let d = stack.length - 1; d >= 0; d--) if (names.has(stack[d].name)) return stack[d].name;
    return null;
  };
  const closeAbove = (name) => {
    for (let d = stack.length - 1; d >= 0; d--) {
      if (stack[d].name === name) {
        for (let e = stack.length - 1; e > d; e--) out.push(`</${stack[e].name}>`);
        stack.length = d + 1;
        return;
      }
    }
  };
  const closeThrough = (name) => {
    let depth = -1;
    for (let d = stack.length - 1; d >= 0; d--) {
      if (stack[d].name === name) {
        depth = d;
        break;
      }
    }
    if (depth === -1) return;
    for (let d = stack.length - 1; d >= depth; d--) {
      out.push(`</${stack[d].name}>`);
    }
    stack.length = depth;
  };
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      out.push(escapeText(html.slice(i)));
      break;
    }
    if (lt > i) out.push(escapeText(html.slice(i, lt)));
    const next = html[lt + 1];
    if (html.startsWith("<!--", lt)) {
      const close = html.indexOf("-->", lt + 4);
      i = close === -1 ? html.length : close + 3;
      continue;
    }
    if (next === "!" || next === "?") {
      const gt = html.indexOf(">", lt);
      i = gt === -1 ? html.length : gt + 1;
      continue;
    }
    if (next === "/") {
      const nameStart = lt + 2;
      let j2 = nameStart;
      while (j2 < html.length && /[a-zA-Z0-9]/.test(html[j2])) j2++;
      const raw2 = html.slice(nameStart, j2).toLowerCase();
      const gt = html.indexOf(">", j2);
      i = gt === -1 ? html.length : gt + 1;
      const canonical2 = aliases[raw2];
      if (canonical2 && !VOID_TAGS.has(canonical2)) closeThrough(canonical2);
      continue;
    }
    if (!next || !/[a-zA-Z]/.test(next)) {
      out.push(escapeText("<"));
      i = lt + 1;
      continue;
    }
    let j = lt + 1;
    while (j < html.length && /[a-zA-Z0-9]/.test(html[j])) j++;
    const raw = html.slice(lt + 1, j).toLowerCase();
    const { attrs, end } = readTag(html, j);
    i = end;
    if (DROP_CONTENT.has(raw)) {
      i = skipContent(html, end, raw);
      continue;
    }
    const canonical = aliases[raw];
    if (!canonical) continue;
    if (canonical === "img") {
      const src = safeImageSrc(attrs.src ?? "") ?? (options?.rootRelative ? safeRootRelativeUrl(attrs.src ?? "") : null);
      if (src === null) continue;
      const alt = escapeAttribute(decodeEntities(attrs.alt ?? ""));
      const width = safeImageWidth(decodeEntities(attrs.width ?? ""));
      const alignment = imageAlignmentAttributes(decodeEntities(attrs["data-align"] ?? ""));
      const position = alignment["data-align"] ? ` data-align="${alignment["data-align"]}" style="${alignment.style}"` : "";
      out.push(`<img src="${escapeAttribute(src)}" alt="${alt}"${width === null ? "" : ` width="${width}"`}${position} />`);
      continue;
    }
    if (VOID_TAGS.has(canonical)) {
      out.push(`<${canonical} />`);
      continue;
    }
    if (canonical === "a") {
      if (innermost(ANCHOR_SCOPE) === "a") closeThrough("a");
      const href = safeHref(attrs.href ?? "") ?? (options?.rootRelative ? safeRootRelativeUrl(attrs.href ?? "") : null);
      if (href === null) continue;
      out.push(`<a href="${escapeAttribute(href)}" target="_blank" rel="noopener noreferrer">`);
      stack.push({ name: "a" });
      continue;
    }
    if (TABLE_PARTS.has(canonical)) {
      const scope = innermost(TABLE_SCOPE[canonical]);
      if (scope === null) continue;
      if (SECTIONS.has(canonical)) {
        if (SECTIONS.has(scope)) closeThrough(scope);
        else closeAbove("table");
      } else if (canonical === "tr") {
        if (scope === "tr" || CELLS.has(scope)) closeThrough("tr");
      } else {
        if (CELLS.has(scope)) closeThrough(scope);
        if (innermost(ROW_OR_GROUP) !== "tr") {
          out.push("<tr>");
          stack.push({ name: "tr" });
        }
      }
      if (CELLS.has(canonical)) {
        const colspan = safeTableSpan(decodeEntities(attrs.colspan ?? ""));
        const rowspan = safeTableSpan(decodeEntities(attrs.rowspan ?? ""));
        out.push(`<${canonical}${colspan && colspan > 1 ? ` colspan="${colspan}"` : ""}${rowspan && rowspan > 1 ? ` rowspan="${rowspan}"` : ""}>`);
        stack.push({ name: canonical });
        continue;
      }
    }
    if (canonical === "li" && stack.at(-1)?.name === "li") closeThrough("li");
    if (canonical === "p" && stack.some((tag) => tag.name === "p")) closeThrough("p");
    if (CLOSES_PARAGRAPH.has(canonical) && stack.some((tag) => tag.name === "p")) closeThrough("p");
    out.push(`<${canonical}>`);
    stack.push({ name: canonical });
  }
  for (let d = stack.length - 1; d >= 0; d--) out.push(`</${stack[d].name}>`);
  return collapseEmpty(out.join(""), empty);
}
var CLOSES_PARAGRAPH = /* @__PURE__ */ new Set(["blockquote", "pre", "h1", "h2", "h3", "table"]);
var CELLS = /* @__PURE__ */ new Set(["td", "th"]);
var SECTIONS = /* @__PURE__ */ new Set(["thead", "tbody"]);
var TABLE_PARTS = /* @__PURE__ */ new Set(["thead", "tbody", "tr", "td", "th"]);
var TABLE_SCOPE = {
  thead: /* @__PURE__ */ new Set(["table", "thead", "tbody", "tr", "td", "th"]),
  tbody: /* @__PURE__ */ new Set(["table", "thead", "tbody", "tr", "td", "th"]),
  tr: /* @__PURE__ */ new Set(["table", "thead", "tbody", "tr", "td", "th"]),
  td: /* @__PURE__ */ new Set(["table", "thead", "tbody", "tr", "td", "th"]),
  th: /* @__PURE__ */ new Set(["table", "thead", "tbody", "tr", "td", "th"])
};
var ROW_OR_GROUP = /* @__PURE__ */ new Set(["table", "thead", "tbody", "tr"]);
var ANCHOR_SCOPE = /* @__PURE__ */ new Set(["a", "td", "th"]);
function collapseEmpty(html, empty) {
  let previous;
  let current = html;
  do {
    previous = current;
    current = current.replace(empty, "");
  } while (current !== previous);
  return current;
}
function isRichTextEmpty(html) {
  if (!html) return true;
  const stored = sanitizeRichText(html, { formatting: "extended", images: true, tables: true });
  if (/<(img|table)\b/.test(stored)) return false;
  const text = decodeEntities(stored.replace(/<[^>]*>/g, ""));
  return text.replace(/[\s\u00a0]/g, "") === "";
}

// src/lib/rich-text-prose.ts
var RICH_TEXT_TABLE_PROSE = [
  "[&_table]:my-2 [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:border-collapse",
  "[&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_td]:align-top [&_td]:min-w-16",
  "[&_th]:border [&_th]:border-border [&_th]:bg-surface-overlay [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold [&_th]:text-text-primary [&_th]:min-w-16",
  "[&_td_p]:my-0 [&_th_p]:my-0"
].join(" ");
var RICH_TEXT_PROSE = [
  "[&_a]:text-accent-text [&_a]:underline [&_a]:underline-offset-2",
  // flow-root: a list beside a wrapped image starts after it, so its
  // bullets are not drawn over the image.
  "[&_ol]:my-1 [&_ol]:flow-root [&_ol]:list-decimal [&_ol]:pl-5",
  "[&_ul]:my-1 [&_ul]:flow-root [&_ul]:list-disc [&_ul]:pl-5",
  "[&_li]:my-0.5",
  "[&_p]:my-1 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0",
  "[&_strong]:font-semibold [&_strong]:text-text-primary [&_s]:line-through",
  "[&_h1]:mt-3 [&_h1]:mb-1 [&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:text-accent-text [&_h1:first-child]:mt-0",
  "[&_h2]:mt-3 [&_h2]:mb-1 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-info-text [&_h2:first-child]:mt-0",
  "[&_h3]:mt-2 [&_h3]:mb-1 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-text-primary [&_h3:first-child]:mt-0",
  "[&_h1_strong]:text-inherit [&_h2_strong]:text-inherit [&_h3_strong]:text-inherit",
  "[&_blockquote]:my-2 [&_blockquote]:border-l-[3px] [&_blockquote]:border-accent [&_blockquote]:pl-3 [&_blockquote]:text-text-secondary",
  "[&_code]:rounded-sm [&_code]:bg-surface-overlay [&_code]:px-1 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.8125rem] [&_code]:text-accent-text",
  "[&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:whitespace-pre [&_pre]:rounded-md [&_pre]:border [&_pre]:border-border-subtle [&_pre]:bg-surface-overlay [&_pre]:px-3 [&_pre]:py-2 [&_pre]:font-mono [&_pre]:text-[0.8125rem] [&_pre]:leading-relaxed",
  "[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-text-primary",
  "[&_img]:my-2 [&_img]:block [&_img]:mx-auto [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg",
  RICH_TEXT_TABLE_PROSE
].join(" ");

// src/lib/link-href.ts
var TARGET_ONLY = /^\{\{\s*([a-z0-9_]+)\s*\}\}$/i;
var SCHEME = /^[a-z][a-z0-9+-]*:/i;
var ANY_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
var HOST_PORT = /^[a-z0-9-]+(\.[a-z0-9-]+)+:\d+(?:[/?#]|$)/i;
function parses(url) {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}
function normalizeLinkHref(input, { targets = [] } = {}) {
  const s = input.trim();
  if (s === "") return { ok: false, reason: "empty" };
  if (s.includes("{{") || s.includes("}}")) {
    const name = TARGET_ONLY.exec(s)?.[1].toLowerCase();
    const canonical = name === void 0 ? void 0 : `{{${name}}}`;
    if (canonical !== void 0 && targets.includes(canonical)) {
      return { ok: true, href: canonical };
    }
    return { ok: false, reason: targets.length > 0 ? "placeholder" : "scheme" };
  }
  if (/\s/.test(s)) return { ok: false, reason: "scheme" };
  if (/^mailto:./i.test(s)) return { ok: true, href: s };
  if (/^https?:\/\//i.test(s)) {
    return parses(s)?.hostname ? { ok: true, href: s } : { ok: false, reason: "scheme" };
  }
  if (SCHEME.test(s)) return { ok: false, reason: "scheme" };
  if (/^[^@/]+@[^@/]+\.[^@/]+$/.test(s)) return { ok: true, href: `mailto:${s}` };
  if (s.startsWith("/")) return { ok: false, reason: "scheme" };
  const href = `https://${s}`;
  return parses(href)?.hostname.includes(".") ? { ok: true, href } : { ok: false, reason: "scheme" };
}
var INVISIBLE = /[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g;
function isAllowedEditorHref(url) {
  const s = (url ?? "").replace(INVISIBLE, "");
  if (s === "") return true;
  if (/^(https?|mailto):/i.test(s)) return true;
  return !ANY_SCHEME.test(s) || HOST_PORT.test(s);
}
function orList(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}
function linkHrefErrorMessage(reason, { targets = [] } = {}) {
  if (reason === "empty") return "Enter a URL.";
  if (targets.length === 0) {
    return "Use a web address, including https://, or an email link (mailto:\u2026).";
  }
  const list = orList(targets);
  if (reason === "placeholder") {
    return `Only ${list} can be used as a link. Use it on its own, or enter a web address.`;
  }
  return `Use a web address, including https://, an email link (mailto:\u2026) or ${list}.`;
}

// src/lib/categorical-colors.ts
var PALETTE_SIZE = 11;
var CATEGORICAL_PALETTE = Array.from(
  { length: PALETTE_SIZE },
  (_, i) => `var(--color-category-${i + 1})`
);
var NEUTRAL_CATEGORICAL_COLOR = "var(--color-category-neutral)";
var OVERFLOW_SEGMENT_COLOR = "var(--color-category-overflow)";
var MAX_CHIP_SEGMENTS = 4;
function getCategoricalColor(id) {
  const index = (id % PALETTE_SIZE + PALETTE_SIZE) % PALETTE_SIZE;
  return CATEGORICAL_PALETTE[index];
}
function getCategoricalSegments(ids) {
  if (ids.length === 0) return [{ color: NEUTRAL_CATEGORICAL_COLOR }];
  if (ids.length <= MAX_CHIP_SEGMENTS) {
    return ids.map((id) => ({ color: getCategoricalColor(id) }));
  }
  const visible = ids.slice(0, MAX_CHIP_SEGMENTS - 1);
  return [
    ...visible.map((id) => ({ color: getCategoricalColor(id) })),
    { color: OVERFLOW_SEGMENT_COLOR, overflowCount: ids.length - visible.length }
  ];
}

// src/lib/theme-script.ts
var THEME_STORAGE_KEY = "carbon-theme";
function themeScript({ defaultTheme = "dark" } = {}) {
  const fallback = defaultTheme === "light" ? "light" : "dark";
  return `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark")t="${fallback}";var c=document.documentElement.classList;c.remove("light","dark");c.add(t);}catch(e){}})();`;
}
var THEME_SCRIPT = themeScript();

export { CATEGORICAL_PALETTE, IMAGE_ALIGNMENTS, MAX_CHIP_SEGMENTS, MAX_TABLE_SPAN, NEUTRAL_CATEGORICAL_COLOR, OVERFLOW_SEGMENT_COLOR, RICH_TEXT_EXTENDED_TAGS, RICH_TEXT_IMAGE_TAGS, RICH_TEXT_PROSE, RICH_TEXT_TABLE_PROSE, RICH_TEXT_TABLE_TAGS, RICH_TEXT_TAGS, THEME_SCRIPT, cn, deriveAvatarInitials, formatDate, formatMoney, formatPeriodLabel, getCategoricalColor, getCategoricalSegments, imageAlignmentAttributes, isAllowedEditorHref, isRichTextEmpty, linkHrefErrorMessage, normalizeLinkHref, richTextTags, safeHref, safeImageAlignment, safeTableSpan, sanitizeRichText, themeScript };
