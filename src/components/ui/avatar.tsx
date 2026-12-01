"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import { cn } from "@/lib/cn";
import { deriveAvatarInitials } from "./avatar-initials";
import { UserIcon } from "./icons";

const sizeClasses = {
  xs: "size-7 text-xs",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
} as const;

const iconSizes = { xs: 14, sm: 16, md: 20, lg: 24 } as const;

type ImageStatus = "loading" | "loaded" | "error";

// The cached-image check must run before paint; on the server there is no
// layout phase (and React 18 warns about one).
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface AvatarProps {
  /** The person's name. The initials come from its first and last word. */
  name?: string | null;
  /** Used for the initials when the name gives none: the part before the @ only. */
  email?: string | null;
  /**
   * The person's photo, cropped to the circle. While it is missing, loading
   * or broken, the initials show instead, so a broken link never leaves a
   * broken-image icon.
   */
  src?: string | null;
  size?: keyof typeof sizeClasses;
  /**
   * Sent with the photo request. `no-referrer` by default, so the page's URL
   * (which can name a person) never reaches the photo's host. Set it when the
   * host only serves requests with a referrer.
   */
  referrerPolicy?: React.ImgHTMLAttributes<HTMLImageElement>["referrerPolicy"];
  className?: string;
}

/**
 * A person: their photo when `src` loads, otherwise their initials (from the
 * name, or from the email before the @), otherwise a person icon. A circle in
 * the muted accent, the same color for everyone.
 *
 * Which mark to use:
 * - A person: `Avatar` (a circle).
 * - A third-party tool, or a Carbon record that is not an app (a product, a
 *   tool): `Monogram` (a rounded square).
 * - A Carbon app's own brand: `ProductMark` (a solid accent square and the
 *   app's name).
 * Never add `rounded-full` to a `Monogram` to make it a person. Use `Avatar`.
 *
 * It is decorative and hidden from screen readers, and it is never a button.
 * Show the person's name as text beside it, or put it in the `aria-label` of
 * the `Button` around it. For an account menu:
 * `<Button variant="ghost" size="icon" className="rounded-full" aria-label="Account: …">`
 * with `<Avatar size="xs" … />` inside.
 *
 * Sizes: xs 28px (account menus), sm 32px (table rows), md 40px (lists),
 * lg 48px (cards and page headers). sm, md and lg match `Monogram`. xs does
 * not: a Monogram's xs is 20px.
 */
export function Avatar({
  name,
  email,
  src,
  size = "md",
  referrerPolicy = "no-referrer",
  className,
}: AvatarProps): ReactElement {
  // What the last photo did, keyed by its src: a new src reads as loading, so
  // it gets its own chance even after an earlier one failed.
  const [result, setResult] = useState<{ src: string; status: ImageStatus } | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const image = src || null;
  // No photo: forget the last result, so the same URL coming back later (after
  // "viewing as", say) starts as loading, with the initials showing.
  // A different photo forgets the last result too, so a photo that failed
  // earlier gets another try when the app switches back to it.
  if (result !== null && result.src !== image) setResult(null);
  const status = !image ? "idle" : result?.src === image ? result.status : "loading";
  const initials = deriveAvatarInitials(name, email);
  // A new src shows the initials until it loads. Holding the old photo instead
  // could show one person's photo for another, or an empty circle if the old
  // URL had expired.
  const showsPhoto = status === "loaded";

  function settle(target: string, next: ImageStatus) {
    setResult((prev) =>
      prev?.src === target && prev.status === next ? prev : { src: target, status: next },
    );
  }

  // A photo can finish before React attaches its handlers (cached, or loaded
  // before hydration), and then no event ever arrives. Read it off the element.
  // Only a photo the browser has requested counts: a lazy one below the fold
  // can read complete with no width before it starts. A requested one with no
  // width (an SVG with only a viewBox) is decoded; only a decode that works
  // marks it loaded. Broken is left to the error event, so a photo is never
  // dropped on a guess; until then the initials show.
  useIsomorphicLayoutEffect(() => {
    const el = imgRef.current;
    if (!image || !el?.complete || !el.currentSrc) return;
    if (el.naturalWidth > 0) {
      settle(image, "loaded");
      return;
    }
    if (typeof el.decode !== "function") return; // the events will say
    let current = true;
    el.decode().then(
      () => current && settle(image, "loaded"),
      () => {},
    );
    return () => {
      current = false;
    };
  }, [image]);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-accent-muted text-accent-text font-semibold",
        // A photo with transparent pixels shows the page behind it, not amber.
        showsPhoto && "bg-transparent",
        sizeClasses[size],
        className,
      )}
    >
      {!showsPhoto && (initials || <UserIcon size={iconSizes[size]} />)}

      {image && status !== "error" && (
        // Transparent, not hidden, until it loads: a browser never starts a
        // lazy image that is display:none.
        <img
          key={image}
          ref={imgRef}
          src={image}
          alt=""
          referrerPolicy={referrerPolicy}
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => settle(image, "loaded")}
          onError={() => settle(image, "error")}
          className={cn(
            "absolute inset-0 size-full object-cover",
            status === "loaded" ? "opacity-100" : "opacity-0",
          )}
        />
      )}
    </span>
  );
}
