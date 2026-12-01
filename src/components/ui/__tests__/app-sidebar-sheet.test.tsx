import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppSidebar } from "../app-sidebar";
import { AppSidebarGroup, AppSidebarItem, AppSidebarTrigger } from "../app-sidebar-parts";
import { LayoutDashboardIcon, UsersIcon } from "../icons";

afterEach(() => {
  vi.restoreAllMocks();
});

function Phone({
  initialOpen = false,
  onOpenChange = () => {},
  onPeopleClick,
  loading = false,
}: {
  initialOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onPeopleClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  loading?: boolean;
}) {
  const [open, setOpen] = useState(initialOpen);
  const change = (next: boolean) => {
    onOpenChange(next);
    setOpen(next);
  };
  return (
    <>
      <header>
        <AppSidebarTrigger onMobileOpenChange={change} />
      </header>
      <AppSidebar
        productName="Backbone"
        collapsed
        onCollapsedChange={() => {}}
        mobileOpen={open}
        onMobileOpenChange={change}
        loading={loading}
        belowBrand={<span>Mode switch</span>}
        sheetOnly={<span>Accounting period</span>}
      >
        <AppSidebarGroup heading="Accounting">
          <AppSidebarItem href="/" label="Dashboard" icon={LayoutDashboardIcon} active />
          <AppSidebarItem asChild label="People" icon={UsersIcon}>
            <a href="/people" onClick={onPeopleClick} />
          </AppSidebarItem>
        </AppSidebarGroup>
      </AppSidebar>
    </>
  );
}

/** matchMedia whose `md` query the test flips, with the listeners it holds. */
function stubViewport(desktop: boolean) {
  const state = { matches: desktop };
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        get matches() {
          return state.matches;
        },
        media: query,
        addEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => listeners.add(fn),
        removeEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => listeners.delete(fn),
      }) as unknown as MediaQueryList,
  );
  return {
    listeners,
    toDesktop: () =>
      act(() => {
        state.matches = true;
        listeners.forEach((fn) => fn({ matches: true } as MediaQueryListEvent));
      }),
  };
}

describe("AppSidebarTrigger", () => {
  it("is a ghost icon button, hidden at md, that opens the Sheet (24)", async () => {
    const onMobileOpenChange = vi.fn();
    render(<AppSidebarTrigger onMobileOpenChange={onMobileOpenChange} />);
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    expect(trigger).toHaveClass("md:hidden", "h-10", "w-10");
    expect(trigger).toHaveAttribute("type", "button");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(trigger);
    expect(onMobileOpenChange).toHaveBeenCalledWith(true);
  });

  it("takes its name from label (33)", () => {
    render(<AppSidebarTrigger onMobileOpenChange={() => {}} label="Abrir navegación" />);
    expect(screen.getByRole("button", { name: "Abrir navegación" })).toBeInTheDocument();
  });
});

describe("AppSidebar phone Sheet", () => {
  it("opens a left Sheet titled by the product, slots in order, always expanded (18, 19, 20)", async () => {
    render(<Phone />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Open navigation" }));

    const dialog = screen.getByRole("dialog", { name: "Backbone" });
    expect(dialog).toHaveClass("left-0", "w-72", "max-w-[85vw]", "md:hidden");
    const slot = within(dialog).getByText("Mode switch");
    const phoneOnly = within(dialog).getByText("Accounting period");
    const nav = within(dialog).getByRole("navigation", { name: "Primary navigation" });
    expect(slot.compareDocumentPosition(phoneOnly)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(phoneOnly.compareDocumentPosition(nav)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    // The aside is collapsed; the Sheet is not.
    expect(within(nav).getByText("Accounting")).not.toHaveClass("sr-only");
    expect(within(nav).getByText("People")).not.toHaveClass("sr-only");
    expect(within(screen.getByRole("complementary", { hidden: true })).queryByText("Accounting period")).toBeNull();
  });

  it("exposes exactly one nav while open (28)", () => {
    render(<Phone initialOpen />);
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
  });

  it("gives every Sheet item a 40px row and leaves desktop rows alone (25)", () => {
    const { unmount } = render(<Phone initialOpen />);
    for (const link of within(screen.getByRole("dialog")).getAllByRole("link")) {
      expect(link).toHaveClass("min-h-10");
    }
    unmount();
    render(<Phone />);
    for (const link of within(screen.getByRole("complementary")).getAllByRole("link")) {
      expect(link).not.toHaveClass("min-h-10");
    }
  });

  it("uses taller skeleton rows in the Sheet while loading (26)", () => {
    render(<Phone initialOpen loading />);
    const rows = within(screen.getByRole("dialog")).getByRole("status").querySelectorAll(".animate-pulse");
    expect(rows).toHaveLength(6);
    for (const row of rows) expect(row).toHaveClass("h-10");
  });

  it("closes after the app's onClick runs (21)", async () => {
    const onOpenChange = vi.fn();
    const onPeopleClick = vi.fn();
    render(<Phone initialOpen onOpenChange={onOpenChange} onPeopleClick={onPeopleClick} />);
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "People" }));
    expect(onPeopleClick).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onPeopleClick.mock.invocationCallOrder[0]).toBeLessThan(onOpenChange.mock.invocationCallOrder[0]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stays open when the app cancels the click, as an unsaved-changes guard does (21)", async () => {
    const onOpenChange = vi.fn();
    const onPeopleClick = vi.fn((e: React.MouseEvent) => e.preventDefault());
    render(<Phone initialOpen onOpenChange={onOpenChange} onPeopleClick={onPeopleClick} />);
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "People" }));
    expect(onPeopleClick).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes for a router link that prevents the default after calling onClick, as Next's Link does (21)", async () => {
    // Slot hands the merged handler to the link as its onClick; a router link
    // calls that first and only then prevents the default for client routing.
    function RouterLink({ onClick, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
      return (
        <a
          {...props}
          onClick={(e) => {
            onClick?.(e);
            if (!e.defaultPrevented) e.preventDefault();
          }}
        />
      );
    }
    const onOpenChange = vi.fn();
    render(
      <AppSidebar productName="B" collapsed={false} onCollapsedChange={() => {}} mobileOpen onMobileOpenChange={onOpenChange}>
        <AppSidebarGroup>
          <AppSidebarItem asChild label="People" icon={UsersIcon}>
            <RouterLink href="/people" />
          </AppSidebarItem>
        </AppSidebarGroup>
      </AppSidebar>,
    );
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "People" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes when the viewport reaches md, with one width listener (22)", async () => {
    const viewport = stubViewport(false);
    const onOpenChange = vi.fn();
    render(<Phone onOpenChange={onOpenChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(viewport.listeners.size).toBe(1);
    viewport.toDesktop();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes at once if it opens on a desktop viewport (22)", () => {
    stubViewport(true);
    const onOpenChange = vi.fn();
    render(<Phone initialOpen onOpenChange={onOpenChange} />);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("returns focus to the trigger on Escape (23)", async () => {
    render(<Phone />);
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    await userEvent.click(trigger);
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("falls back to the trigger when nothing had focus on open (23)", async () => {
    render(<Phone initialOpen />);
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveFocus();
  });
});
