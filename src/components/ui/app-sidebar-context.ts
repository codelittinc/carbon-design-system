"use client";

import { createContext, useContext } from "react";
import { cn } from "@/lib/cn";

/**
 * Tailwind v4's `md` breakpoint, so the JS that closes the phone Sheet and the
 * CSS that hides the desktop aside switch at the same width.
 */
export const MD_QUERY = "(min-width: 48rem)";

/** How many placeholder rows the nav shows while `loading`. */
export const SKELETON_ROWS = 6;

interface AppSidebarContextValue {
  /**
   * Where the nav is drawn: the desktop aside, the phone Sheet, or neither,
   * for an item rendered on its own (a test, a story). Only the aside has a
   * `TooltipProvider`, so only items there are wrapped in a `Tooltip`.
   */
  place: "aside" | "sheet" | "none";
  /** The icon rail. Only ever true in the aside; the Sheet is always expanded. */
  collapsed: boolean;
  /** Closes the phone Sheet after an item is picked. */
  onNavigate?: () => void;
}

export const AppSidebarContext = createContext<AppSidebarContextValue>({
  place: "none",
  collapsed: false,
});

export function useAppSidebarContext(): AppSidebarContextValue {
  return useContext(AppSidebarContext);
}

/**
 * An item's link classes. The rail centres the icon and drops the side
 * padding; the Sheet raises every row to a 40px touch target.
 */
export function appSidebarItemClass(
  active: boolean,
  { place, collapsed }: Pick<AppSidebarContextValue, "place" | "collapsed">,
): string {
  return cn(
    "flex min-w-0 items-center gap-2 rounded-md py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
    collapsed ? "justify-center px-0" : "px-2.5",
    place === "sheet" && "min-h-10",
    active
      ? "bg-accent-muted text-accent-text"
      : "text-text-secondary hover:bg-surface-overlay hover:text-text-primary",
  );
}

/**
 * A group heading. `text-text-secondary`, not `text-text-faint`: faint text on
 * `bg-surface` is about 2.5:1 in both themes and fails the a11y check.
 */
export const appSidebarHeadingClass =
  "mb-1 truncate px-2 text-[10px] font-medium uppercase tracking-widest text-text-secondary";
