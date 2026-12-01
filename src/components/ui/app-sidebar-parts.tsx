"use client";

import {
  Children,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  useContext,
  useId,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cn } from "@/lib/cn";
import { Button } from "./button";
import { MenuIcon } from "./icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { appSidebarHeadingClass, appSidebarItemClass, isNewTabClick, useAppSidebarContext } from "./app-sidebar-context";

/** Any icon component; every lucide icon (and every `*Icon` export here) fits. */
export type AppSidebarIcon = ComponentType<{
  size?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export interface AppSidebarGroupProps {
  /** Shown above the items. `""`, `null` or none draws no heading and no divider. */
  heading?: string | null;
  /**
   * `AppSidebarItem` elements, directly or as an array. A group with none
   * draws nothing. A component of your own that returns `null` still counts as
   * an item, so filter the list before you pass it.
   */
  children?: ReactNode;
  className?: string;
}

/**
 * Whether any item renders, looking inside Fragments (`<>{isAdmin && <Item/>}</>`)
 * and ignoring stray text such as the `0` from `{links.length && …}`. Objects
 * count (an element, or a server component's lazy reference).
 */
function hasItems(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => {
    if (typeof child !== "object" || child === null) return false;
    return isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? hasItems(child.props.children)
      : true;
  });
}

/**
 * One list of items, with an optional heading. In the icon rail the heading
 * becomes a short divider and stays as screen-reader text, so the list keeps
 * its name.
 */
/** Set by a group's list, so an item knows whether it can be an <li>. */
const InGroup = createContext(false);

export function AppSidebarGroup({
  heading,
  children,
  className,
}: AppSidebarGroupProps): ReactElement | null {
  const { collapsed } = useAppSidebarContext();
  const headingId = useId();
  if (!hasItems(children)) return null;
  return (
    <div className={cn("mb-4 last:mb-0", className)}>
      {heading ? (
        <>
          <p id={headingId} className={collapsed ? "sr-only" : appSidebarHeadingClass}>
            {heading}
          </p>
          {collapsed && <div aria-hidden="true" className="mx-auto mb-1 h-px w-6 bg-border" />}
        </>
      ) : null}
      <ul aria-labelledby={heading ? headingId : undefined} className="space-y-0.5">
        <InGroup.Provider value>{children}</InGroup.Provider>
      </ul>
    </div>
  );
}

export interface AppSidebarItemProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> {
  /** The visible text; in the icon rail, the screen-reader text and the tooltip. */
  label: string;
  icon: AppSidebarIcon;
  /** The current page. The app decides; the sidebar never reads the URL. */
  active?: boolean;
  /**
   * Styles your router's link instead of rendering an `<a>`. Pass it EMPTY,
   * `<AppSidebarItem asChild label="People" icon={UsersIcon}><Link href="/people" /></AppSidebarItem>`:
   * the icon and label are put inside it. Its `href`, `onClick` and `data-*`
   * are kept. Put class overrides on the item, not on the link.
   */
  asChild?: boolean;
  children?: ReactNode;
}

/**
 * One nav link. Inside `AppSidebar` it follows the sidebar: icon-only with a
 * tooltip in the rail, a 40px row in the phone Sheet, and picking it closes
 * the Sheet after your own `onClick` runs.
 */
export const AppSidebarItem = forwardRef<HTMLAnchorElement, AppSidebarItemProps>(
  ({ label, icon: Icon, active = false, asChild = false, className, onClick, children, ...props }, ref) => {
    const { place, collapsed, onNavigate } = useAppSidebarContext();
    const inGroup = useContext(InGroup);
    // Always controlled, so the tooltip never shows (or points
    // aria-describedby at missing content) while the sidebar is expanded.
    const [tooltipOpen, setTooltipOpen] = useState(false);
    // Expanding hides the tooltip without Radix calling onOpenChange, so clear
    // it here, or it reopens on its own the next time the rail collapses.
    if (!collapsed && tooltipOpen) setTooltipOpen(false);
    const Comp = asChild ? Slot : "a";
    const link = (
      <Comp
        ref={ref}
        {...props}
        aria-current={active ? "page" : props["aria-current"]}
        className={cn(appSidebarItemClass(active, { place, collapsed }), className)}
        onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
          onClick?.(event);
          // The page stays, so the Sheet does too, when the app cancelled the
          // click (an unsaved-changes guard), on a modified or non-primary click
          // (a new tab), and for a target="_blank" link. A router's own
          // preventDefault comes after this handler (Slot hands it to the
          // router's link as its onClick), so a normal pick still closes it.
          const blank = (event.currentTarget as HTMLAnchorElement).target === "_blank";
          if (!event.defaultPrevented && !isNewTabClick(event) && !blank) onNavigate?.();
        }}
      >
        <Icon size={16} aria-hidden="true" className={cn("shrink-0", active && "text-accent-text")} />
        <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>{label}</span>
        {/* Passed through untouched: a server component's child can be a lazy
            reference, which Slot unwraps itself (see Button). */}
        {/* With asChild this is the app's link; otherwise extras (a badge) are
            hidden in the rail, where only the icon fits. */}
        <Slottable>{asChild || !collapsed ? children : null}</Slottable>
      </Comp>
    );
    // The aside always wraps the link, so it does not remount when the rail
    // opens or closes; the Sheet and a stand-alone item have no provider.
    // A list item only inside a group's list; on its own it is just the link.
    if (place !== "aside") return inGroup ? <li>{link}</li> : link;
    const wrapped = (
        <Tooltip open={collapsed && tooltipOpen} onOpenChange={(open) => setTooltipOpen(collapsed && open)}>
          {/* Radix also describes the link by the open tooltip, so a screen
              reader can hear the label twice in the rail. Radix always adds it;
              accepted (UX design) rather than hidden with a blank label. */}
          <TooltipTrigger asChild>{link}</TooltipTrigger>
          {collapsed && (
            <TooltipContent side="right" align="center" sideOffset={12}>
              {label}
            </TooltipContent>
          )}
        </Tooltip>
    );
    return inGroup ? <li>{wrapped}</li> : wrapped;
  },
);
AppSidebarItem.displayName = "AppSidebarItem";

export interface AppSidebarTriggerProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Called with `true`. Pass the same handler as `AppSidebar`'s. */
  onMobileOpenChange: (open: boolean) => void;
  /** The button's accessible name. */
  label?: string;
  /** Pass `AppSidebar`'s `mobileOpen` to announce whether the Sheet is open (`aria-expanded`). */
  mobileOpen?: boolean;
}

/**
 * The menu button for an app's header that opens the phone Sheet. Hidden at
 * `md` and up, where the sidebar is always on screen. Focus comes back here
 * when the Sheet closes.
 */
export const AppSidebarTrigger = forwardRef<HTMLButtonElement, AppSidebarTriggerProps>(
  ({ onMobileOpenChange, label = "Open navigation", mobileOpen, className, onClick, ...props }, ref) => (
    <Button
      ref={ref}
      {...props}
      type="button"
      variant="ghost"
      size="icon"
      aria-haspopup="dialog"
      aria-expanded={mobileOpen ?? props["aria-expanded"]}
      aria-label={label}
      data-app-sidebar-trigger=""
      className={cn("h-10 w-10 md:hidden", className)}
      onClick={(event) => {
        // A wrapper's handler (a Tooltip's, analytics) runs too; it can cancel.
        onClick?.(event);
        if (!event.defaultPrevented) onMobileOpenChange(true);
      }}
    >
      <MenuIcon size={18} aria-hidden="true" />
    </Button>
  ),
);
AppSidebarTrigger.displayName = "AppSidebarTrigger";
