"use client";

import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { floatingSurfaceClass, optionRowClass } from "@/lib/ui-classes";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { useTheme } from "./theme";

/** How long the pointer can be off both the avatar and the menu before it closes. */
const HOVER_CLOSE_DELAY_MS = 150;

const FOCUSABLE = "a[href], button:not([disabled])";

const AccountMenuContext = createContext<{ close: () => void } | null>(null);

export interface AccountMenuProps {
  /** The signed-in person's name: the avatar's initials, the menu's heading and its label. */
  name?: string | null;
  /** Shown under the name in the menu, and used for the initials when there is no name. */
  email?: string | null;
  /** Their photo. While it is missing, loading or broken, the initials show. */
  src?: string | null;
  /**
   * The account page: your router's link, passed empty, as
   * `link={<Link href="/profile" />}`. The avatar becomes that link, so a
   * click or Enter goes there, and hover, keyboard focus, Space or ArrowDown
   * open the menu. On a touch screen there is no hover: a tap follows the
   * link, so put everything the menu offers on that page too. Without `link`,
   * the avatar is a button and a click or tap opens the menu.
   */
  link?: ReactElement;
  /** The account page is showing: the avatar gets the accent ring. */
  active?: boolean;
  /** The name beside the avatar, from `sm` up. Off by default: just the avatar. */
  showName?: boolean;
  /** Which edge of the avatar the menu lines up with. `end` (the default) suits a header's right corner. */
  align?: "start" | "end";
  /** The menu's rows: `AccountMenuItem`, `AccountMenuThemeItem`, `AccountMenuSeparator`. */
  children: ReactNode;
  className?: string;
}

/**
 * The signed-in person's avatar in an app header, with their account menu:
 * their name and email at the top, then the rows you pass (Profile, the theme,
 * Sign out). It opens on hover, on keyboard focus, and on Space or ArrowDown,
 * which also move focus into it; Escape closes it and returns focus to the
 * avatar. It closes when the pointer has left both the avatar and the menu,
 * on a click outside, when focus leaves it, and when a row is picked.
 *
 * ```tsx
 * <AccountMenu name={user.name} email={user.email} src={user.image}
 *   link={<Link href="/profile" />} active={pathname === "/profile"}>
 *   <AccountMenuItem asChild><Link href="/profile">Profile</Link></AccountMenuItem>
 *   <AccountMenuThemeItem />
 *   <AccountMenuSeparator />
 *   <AccountMenuItem onClick={signOut}>Sign out</AccountMenuItem>
 * </AccountMenu>
 * ```
 *
 * The menu is drawn in place, not in a portal, so tabbing from the avatar
 * goes straight into it. Keep the header around it free of `overflow-hidden`.
 */
export function AccountMenu({
  name,
  email,
  src,
  link,
  active = false,
  showName = false,
  align = "end",
  children,
  className,
}: AccountMenuProps): ReactElement {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set while Escape hands focus back to the avatar, so that focus doesn't reopen the menu.
  const refocusing = useRef(false);
  // Set when the keyboard opens the menu, so its first row takes focus once drawn.
  const focusFirst = useRef(false);
  const panelId = useId();

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const show = () => {
    cancelClose();
    setOpen(true);
  };
  const close = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setOpen(false);
  }, []);
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY_MS);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, close]);

  useEffect(() => () => cancelClose(), []);

  useEffect(() => {
    if (!open || !focusFirst.current) return;
    focusFirst.current = false;
    panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  }, [open]);

  const label = name?.trim() || email?.trim() || "your account";
  const avatar = <Avatar name={name} email={email} src={src} size="xs" />;
  const triggerContent = showName ? (
    <>
      {avatar}
      <span className="sr-only text-sm font-medium sm:not-sr-only">{label}</span>
    </>
  ) : (
    avatar
  );
  const triggerProps = {
    "aria-label": `Account: ${label}`,
    "aria-haspopup": "true" as const,
    "aria-expanded": open,
    "aria-controls": open ? panelId : undefined,
    "data-active": active || undefined,
    title: email ?? undefined,
  };
  const triggerClass = cn(
    "rounded-full data-[active]:ring-2 data-[active]:ring-accent-text",
    showName ? "h-auto gap-2 py-0.5 pl-0.5 pr-2 sm:pr-3" : "h-8 w-8 p-0.5",
  );

  return (
    <AccountMenuContext.Provider value={{ close }}>
      <div
        ref={rootRef}
        className={cn("relative inline-flex", className)}
        onMouseEnter={show}
        onMouseLeave={closeSoon}
        onFocus={() => {
          if (!refocusing.current) show();
        }}
        onBlur={(e) => {
          // A null relatedTarget is also what a click on something unfocusable
          // inside the menu gives (Safari does not focus buttons on click), and
          // closing then would eat the click. Leaving with the pointer and
          // clicking outside cover that case.
          if (e.relatedTarget && !rootRef.current?.contains(e.relatedTarget as Node)) close();
        }}
        onKeyDown={(e) => {
          // Enter stays with the avatar (a link follows it); Space and
          // ArrowDown open the menu and move into it.
          if ((e.key === " " || e.key === "ArrowDown") && triggerRef.current?.contains(e.target as Node)) {
            e.preventDefault();
            if (open) {
              panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
            } else {
              focusFirst.current = true;
              show();
            }
            return;
          }
          if (e.key !== "Escape" || !open) return;
          e.stopPropagation();
          close();
          if (!triggerRef.current?.contains(document.activeElement)) {
            refocusing.current = true;
            triggerRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
            refocusing.current = false;
          }
        }}
      >
        <div ref={triggerRef} className="inline-flex">
          {link && isValidElement(link) ? (
            <Button asChild variant="ghost" className={triggerClass} {...triggerProps}>
              {cloneElement(link, undefined, triggerContent)}
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              className={triggerClass}
              {...triggerProps}
              // A click opens it, for a tap where there is no hover. Never a
              // toggle: with a mouse, hovering has already opened it.
              onClick={show}
            >
              {triggerContent}
            </Button>
          )}
        </div>
        {open && (
          <div
            ref={panelRef}
            id={panelId}
            aria-label="Account menu"
            role="group"
            className={cn(
              floatingSurfaceClass,
              "absolute top-full mt-1 w-56 p-1",
              align === "end" ? "right-0" : "left-0",
            )}
          >
            <div className="border-b border-border px-2 pb-2 pt-1.5">
              <p className="truncate text-sm font-medium text-text-primary">{name?.trim() || email?.trim() || "Account"}</p>
              {email && name?.trim() && <p className="truncate text-xs text-text-muted">{email}</p>}
            </div>
            <div className="flex flex-col gap-0.5 pt-1">{children}</div>
          </div>
        )}
      </div>
    </AccountMenuContext.Provider>
  );
}

// A ghost Button, drawn as a menu row.
const itemClass = cn(
  optionRowClass,
  "h-auto justify-start font-medium hover:bg-surface-overlay hover:text-text-primary focus-visible:bg-surface-overlay focus-visible:text-text-primary disabled:pointer-events-none disabled:opacity-50 aria-[current=page]:bg-accent-muted aria-[current=page]:text-accent-text",
);

export interface AccountMenuItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Draw your router's link instead of a button: `<AccountMenuItem asChild><Link href="/profile">Profile</Link></AccountMenuItem>`. */
  asChild?: boolean;
}

/**
 * One row of the `AccountMenu`: a button, or with `asChild` your link. Picking
 * it closes the menu, unless your `onClick` calls `preventDefault()`. Mark the
 * page being shown with `aria-current="page"` on the link.
 */
export const AccountMenuItem = forwardRef<HTMLButtonElement, AccountMenuItemProps>(
  ({ asChild = false, className, onClick, ...props }, ref) => {
    const menu = useContext(AccountMenuContext);
    return (
      <Button
        ref={ref}
        asChild={asChild}
        variant="ghost"
        {...(asChild ? {} : { type: "button" as const })}
        className={cn(itemClass, className)}
        onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
          // With asChild the link's own handler runs first, and a router link
          // prevents default to navigate client-side: only a preventDefault
          // from this row's onClick keeps the menu open.
          const preventedBefore = e.defaultPrevented;
          onClick?.(e);
          if (preventedBefore || !e.defaultPrevented) menu?.close();
        }}
        {...props}
      />
    );
  },
);
AccountMenuItem.displayName = "AccountMenuItem";

/**
 * The light/dark switch as an `AccountMenu` row, for the `ThemeToggle` that
 * would otherwise sit in the header. It says what a click does ("Light mode"
 * while dark) and leaves the menu open, so the change can be seen. Needs
 * `ThemeProvider`.
 */
export function AccountMenuThemeItem({ className }: { className?: string }): ReactElement {
  const { theme, resolved, toggleTheme } = useTheme();
  // Unless the provider was given a concrete initialTheme, the theme is only
  // known client-side; the menu only draws after a hover or focus, but keep the
  // label stable for a server render of an open menu all the same.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const known = mounted || resolved;
  const isDark = theme === "dark";
  return (
    <Button type="button" variant="ghost" className={cn(itemClass, className)} onClick={toggleTheme}>
      {known && isDark ? (
        <Sun size={16} className="text-amber-500" fill="currentColor" aria-hidden="true" />
      ) : (
        <Moon size={16} className="text-indigo-400" fill="currentColor" aria-hidden="true" />
      )}
      {known && isDark ? "Light mode" : "Dark mode"}
    </Button>
  );
}

/** A rule between groups of `AccountMenu` rows. */
export function AccountMenuSeparator({ className }: { className?: string }): ReactElement {
  return <div role="separator" className={cn("-mx-1 my-1 h-px bg-border", className)} />;
}
