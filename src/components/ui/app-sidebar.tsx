"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cn } from "@/lib/cn";
import { Button } from "./button";
import { PanelLeftCloseIcon, PanelLeftIcon } from "./icons";
import { ProductMark } from "./product-mark";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./sheet";
import { Skeleton } from "./skeleton";
import { TooltipProvider } from "./tooltip";
import { AppSidebarContext, isNewTabClick, MD_QUERY, SKELETON_ROWS } from "./app-sidebar-context";

/** Whether the viewport is at `md` or wider, as a store for useSyncExternalStore. */
let mdQuery: MediaQueryList | null = null;
let mdSource: typeof window.matchMedia | null = null;
function md(): MediaQueryList | null {
  if (typeof window.matchMedia !== "function") return null;
  // One shared list, not one per render; made again only if matchMedia itself
  // is replaced (a test stub). A sidebar mounted before such a swap keeps
  // listening to the old list; apps never replace matchMedia.
  if (mdSource !== window.matchMedia) {
    mdSource = window.matchMedia;
    mdQuery = window.matchMedia(MD_QUERY);
  }
  return mdQuery;
}

function subscribeToMd(onChange: () => void): () => void {
  const query = md();
  if (!query) return () => {};
  if (typeof query.addEventListener === "function") {
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }
  query.addListener(onChange);
  return () => query.removeListener(onChange);
}

function readMd(): boolean {
  return md()?.matches ?? false;
}

/** useLayoutEffect in the browser, useEffect on the server (no SSR warning). */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface AppSidebarProps {
  /** Drawn with `ProductMark`; also the phone Sheet's title. */
  productName: string;
  /** The letter in the mark. Defaults to the first letter of `productName`. */
  productInitial?: string;
  /**
   * Makes the brand row a link: your router's link, passed EMPTY, e.g.
   * `<Link href="/" />`. Without it the brand is not focusable.
   */
  brandLink?: ReactElement;
  /** The icon rail. Controlled only: the sidebar never stores it. */
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  /** The phone Sheet. Controlled only; open it with `AppSidebarTrigger`. */
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  /** Shows placeholder rows instead of the groups. */
  loading?: boolean;
  /** Under the brand when expanded, and under the Sheet's title. Hidden in the rail. */
  belowBrand?: ReactNode;
  /** Only in the phone Sheet, after `belowBrand`. */
  sheetOnly?: ReactNode;
  /** `AppSidebarGroup` elements. */
  children?: ReactNode;
  /** On the desktop aside, merged last, so `top-*` and `h-*` can offset it. */
  className?: string;
  /** On the phone Sheet's panel, merged last. */
  sheetClassName?: string;
  navLabel?: string;
  loadingLabel?: string;
  collapseLabel?: string;
  expandLabel?: string;
}

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/50";

function BrandRow({
  name,
  initial,
  link,
  compact,
}: {
  name: string;
  initial?: string;
  link?: ReactElement;
  compact: boolean;
}): ReactElement {
  const className = cn(
    "flex h-[var(--header-height)] shrink-0 items-center overflow-hidden whitespace-nowrap border-b border-border-subtle px-4",
    compact && "justify-center px-0",
  );
  const mark = <ProductMark name={name} initial={initial} compact={compact} />;
  if (!link) return <div className={className}>{mark}</div>;
  return (
    <Slot className={cn(className, focusRing)}>
      {mark}
      <Slottable>{link}</Slottable>
    </Slot>
  );
}

function NavBody({
  label,
  loading,
  loadingLabel,
  inSheet,
  children,
}: {
  label: string;
  loading: boolean;
  loadingLabel: string;
  inSheet: boolean;
  children?: ReactNode;
}): ReactElement {
  return (
    <nav
      aria-label={label}
      aria-busy={loading || undefined}
      className="min-h-0 flex-1 overflow-y-auto px-2 py-3"
    >
      {loading ? (
        <div role="status" aria-label={loadingLabel} className="space-y-2">
          {/* Live regions announce their text, not their label. */}
          <span className="sr-only">{loadingLabel}</span>
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <Skeleton key={i} aria-hidden="true" className={cn("w-full", inSheet ? "h-10" : "h-7")} />
          ))}
        </div>
      ) : (
        children
      )}
    </nav>
  );
}

/**
 * The Carbon app sidebar: a fixed left column at `md` and up that collapses to
 * an icon rail, and a left Sheet below `md` with the same items. The app owns
 * the links, which item is active, and both open states; the sidebar reads no
 * URL and stores nothing.
 */
export const AppSidebar = forwardRef<HTMLElement, AppSidebarProps>(
  (
    {
      productName,
      productInitial,
      brandLink,
      collapsed,
      onCollapsedChange,
      mobileOpen,
      onMobileOpenChange,
      loading = false,
      belowBrand,
      sheetOnly,
      children,
      className,
      sheetClassName,
      navLabel = "Primary navigation",
      loadingLabel = "Loading navigation",
      collapseLabel = "Collapse sidebar",
      expandLabel = "Expand sidebar",
    },
    ref,
  ) => {
    // The latest handler, so an inline function does not re-subscribe the
    // breakpoint listener on every render.
    // A layout effect declared first, so the breakpoint layout effect below
    // never calls the previous render's handler.
    const onMobileOpenChangeRef = useRef(onMobileOpenChange);
    useIsomorphicLayoutEffect(() => {
      onMobileOpenChangeRef.current = onMobileOpenChange;
    });

    const desktop = useSyncExternalStore(subscribeToMd, readMd, () => false);

    // Close the Sheet once the viewport reaches `md`, so no focus trap is left
    // over a desktop layout. A layout effect, so it runs before the browser
    // paints; the width comes from the same store the render reads.
    useIsomorphicLayoutEffect(() => {
      if (mobileOpen && desktop) onMobileOpenChangeRef.current(false);
    }, [mobileOpen, desktop]);

    // Radix returns focus only to its own Dialog.Trigger, and ours sits in the
    // app's header outside the Sheet. So remember what had focus on open, and
    // fall back to the trigger when that was nothing (a tap in Safari).
    const returnFocusRef = useRef<HTMLElement | null>(null);
    const returnFocus = (event: Event) => {
      event.preventDefault();
      const saved = returnFocusRef.current;
      returnFocusRef.current = null;
      // focus() does nothing on a hidden element (the trigger is hidden once
      // the window reaches md), so each step checks where focus landed.
      const tryFocus = (el: HTMLElement | null | undefined) => {
        if (!el || el === document.body || !el.isConnected) return false;
        el.focus();
        return document.activeElement === el;
      };
      if (tryFocus(saved)) return;
      for (const trigger of document.querySelectorAll<HTMLElement>("[data-app-sidebar-trigger]")) {
        if (tryFocus(trigger)) return;
      }
      // Widened past md: the aside is on screen, so start at its first control.
      // Each in turn: the first may be hidden (a button in the rail's slot).
      for (const el of asideRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []) {
        if (tryFocus(el)) return;
      }
    };

    // Stable, so the Sheet's context value doesn't change on every render.
    const closeSheet = useCallback(() => onMobileOpenChangeRef.current(false), []);

    // The Sheet's content stays mounted while its 300ms exit animation plays.
    // Track it, so the aside waits for it to unmount before mounting its own
    // items and slot again: one copy at a time, refs never left null.
    const [sheetMounted, setSheetMounted] = useState(false);
    const sheetContentRef = useCallback((node: HTMLDivElement | null) => setSheetMounted(node !== null), []);
    // The Sheet only opens below md. At md and up it would be hidden and closed
    // at once, so the visible aside keeps its items (and their focus and state)
    // instead of dropping them for a frame. The width comes from a store whose
    // server snapshot is "not desktop", so hydration always matches.
    const sheetOpen = mobileOpen && !desktop;
    const sheetHolds = sheetOpen || sheetMounted;

    // Collapsing hides the slot under the brand. If focus was in it, hand it to
    // the toggle instead of letting it fall to the page body.
    const slotRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    useIsomorphicLayoutEffect(() => {
      if (collapsed && slotRef.current?.contains(document.activeElement)) toggleRef.current?.focus();
    }, [collapsed]);

    const asideContext = useMemo(() => ({ place: "aside" as const, collapsed }), [collapsed]);
    const sheetContext = useMemo(
      () => ({ place: "sheet" as const, collapsed: false, onNavigate: closeSheet }),
      [closeSheet],
    );

    // Stable, so a callback ref is not detached and reattached on every
    // render; a React 19 ref's cleanup is passed back to React.
    const asideRef = useRef<HTMLElement | null>(null);
    const setAsideRef = useCallback(
      (node: HTMLElement | null) => {
        asideRef.current = node;
        if (typeof ref === "function") {
          const cleanup: unknown = ref(node);
          if (typeof cleanup === "function") {
            return () => {
              asideRef.current = null;
              (cleanup as () => void)();
            };
          }
        } else if (ref) {
          ref.current = node;
        }
        return undefined;
      },
      [ref],
    );

    return (
      <>
        <aside
          ref={setAsideRef}
          className={cn(
            "fixed left-0 top-0 z-30 hidden h-dvh flex-col overflow-hidden border-r border-border-subtle bg-surface transition-[width] duration-200 ease-in-out motion-reduce:transition-none md:flex",
            collapsed ? "w-[var(--sidebar-collapsed-width)]" : "w-[var(--sidebar-width)]",
            className,
          )}
        >
          <TooltipProvider delayDuration={400}>
            {/* Like the items, the brand link is mounted once: the Sheet's
                title has it while the Sheet holds the nav. */}
            <BrandRow
              name={productName}
              initial={productInitial}
              link={sheetHolds ? undefined : brandLink}
              compact={collapsed}
            />
            {/* While the Sheet is open (below md, where the aside is hidden), the
                aside drops its items and slot, so each is mounted once: an
                item's ref, id or data-tour points at the copy on screen. In the
                rail the slot is only hidden, so its own state survives. */}
            {belowBrand && !sheetHolds ? (
              <div ref={slotRef} className={cn("shrink-0 border-b border-border-subtle px-3 py-2", collapsed && "hidden")}>
                {belowBrand}
              </div>
            ) : null}
            <AppSidebarContext.Provider value={asideContext}>
              <NavBody label={navLabel} loading={loading} loadingLabel={loadingLabel} inSheet={false}>
                {sheetHolds ? null : children}
              </NavBody>
            </AppSidebarContext.Provider>
            <Button
              ref={toggleRef}
              type="button"
              variant="ghost"
              aria-label={collapsed ? expandLabel : collapseLabel}
              onClick={() => onCollapsedChange(!collapsed)}
              className="h-10 w-full shrink-0 rounded-none border-t border-border-subtle text-text-muted hover:text-text-primary focus-visible:ring-inset"
            >
              {collapsed ? (
                <PanelLeftIcon size={16} aria-hidden="true" />
              ) : (
                <PanelLeftCloseIcon size={16} aria-hidden="true" />
              )}
            </Button>
          </TooltipProvider>
        </aside>
        <Sheet open={sheetOpen} onOpenChange={onMobileOpenChange}>
          <SheetContent
            ref={sheetContentRef}
            side="left"
            aria-describedby={undefined}
            className={cn("w-72 max-w-[85vw] md:hidden", sheetClassName)}
            overlayClassName="md:hidden"
            onOpenAutoFocus={() => {
              returnFocusRef.current = document.activeElement as HTMLElement | null;
            }}
            onCloseAutoFocus={returnFocus}
          >
            <SheetHeader className="pl-4 pr-12">
              <SheetTitle className="font-normal">
                {brandLink ? (
                  // The same home link as the desktop brand; picking it closes the Sheet.
                  <Slot
                    className={cn("inline-flex rounded-md", focusRing)}
                    onClick={(event: React.MouseEvent) => {
                      const blank = (event.currentTarget as HTMLAnchorElement).target === "_blank";
                      if (!event.defaultPrevented && !isNewTabClick(event) && !blank) closeSheet();
                    }}
                  >
                    <ProductMark name={productName} initial={productInitial} />
                    <Slottable>{brandLink}</Slottable>
                  </Slot>
                ) : (
                  <ProductMark name={productName} initial={productInitial} />
                )}
              </SheetTitle>
            </SheetHeader>
            {belowBrand ? <div className="border-b border-border px-3 py-2">{belowBrand}</div> : null}
            {sheetOnly ? <div className="border-b border-border px-3 py-2">{sheetOnly}</div> : null}
            <AppSidebarContext.Provider value={sheetContext}>
              <NavBody label={navLabel} loading={loading} loadingLabel={loadingLabel} inSheet>
                {children}
              </NavBody>
            </AppSidebarContext.Provider>
          </SheetContent>
        </Sheet>
      </>
    );
  },
);
AppSidebar.displayName = "AppSidebar";
