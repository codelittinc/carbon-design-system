import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppSidebar } from "../app-sidebar";
import { AppSidebarGroup, AppSidebarItem, AppSidebarTrigger } from "../app-sidebar-parts";
import { LayoutDashboardIcon, UsersIcon } from "../icons";

// Follow-ups from the PR #103 review: focus after a resize, old Safari's
// matchMedia, modified clicks, the phone brand link, aria-expanded, and a
// rail tooltip left open across an expand.

afterEach(() => {
  vi.restoreAllMocks();
});

function Harness({
  collapsed = true,
  brandLink,
  onOpenChange = () => {},
}: {
  collapsed?: boolean;
  brandLink?: ReactElement;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const change = (next: boolean) => {
    onOpenChange(next);
    setOpen(next);
  };
  return (
    <>
      <AppSidebarTrigger onMobileOpenChange={change} mobileOpen={open} />
      <AppSidebar
        productName="Backbone"
        brandLink={brandLink}
        collapsed={collapsed}
        onCollapsedChange={() => {}}
        mobileOpen={open}
        onMobileOpenChange={change}
      >
        <AppSidebarGroup>
          <AppSidebarItem href="/" label="Dashboard" icon={LayoutDashboardIcon} active />
          <AppSidebarItem href="/people" label="People" icon={UsersIcon} />
        </AppSidebarGroup>
      </AppSidebar>
    </>
  );
}

describe("AppSidebar review follow-ups", () => {
  it("moves focus into the aside when the trigger it came from can't take focus", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    await user.click(trigger);
    // As at md, where the trigger is hidden: focus() on it does nothing.
    trigger.setAttribute("disabled", "");
    await user.keyboard("{Escape}");
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.closest("aside")).not.toBeNull();
  });

  it("listens with addListener where MediaQueryList has no addEventListener", async () => {
    const listeners = new Set<(e: MediaQueryListEvent) => void>();
    const state = { matches: false };
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          get matches() {
            return state.matches;
          },
          media: query,
          addListener: (fn: (e: MediaQueryListEvent) => void) => listeners.add(fn),
          removeListener: (fn: (e: MediaQueryListEvent) => void) => listeners.delete(fn),
        }) as unknown as MediaQueryList,
    );
    const onOpenChange = vi.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    expect(listeners.size).toBe(1);
    act(() => {
      state.matches = true;
      listeners.forEach((fn) => fn({ matches: true } as MediaQueryListEvent));
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("keeps the Sheet open on a modified click, and closes it on a plain one", async () => {
    const onOpenChange = vi.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    const people = within(screen.getByRole("dialog")).getByRole("link", { name: "People" });
    fireEvent.click(people, { metaKey: true });
    fireEvent.click(people, { ctrlKey: true });
    fireEvent.click(people, { shiftKey: true });
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    fireEvent.click(people);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("links the brand home in the Sheet too, and closes it when picked", async () => {
    const onOpenChange = vi.fn();
    render(<Harness brandLink={<a href="/" />} onOpenChange={onOpenChange} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    const home = within(screen.getByRole("dialog")).getByRole("link", { name: "Backbone" });
    expect(home).toHaveAttribute("href", "/");
    fireEvent.click(home);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("announces the Sheet state on the trigger; the toggle's label already says what it does", async () => {
    const { rerender } = render(<Harness collapsed />);
    expect(screen.getByRole("button", { name: "Expand sidebar" })).not.toHaveAttribute("aria-expanded");
    rerender(<Harness collapsed={false} />);
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).not.toHaveAttribute("aria-expanded");
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.setup().click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("does not reopen a rail tooltip after an expand and collapse", async () => {
    // A bare sidebar: the rail item is the only thing that can hold the tooltip.
    const Rail = ({ collapsed }: { collapsed: boolean }) => (
      <AppSidebar
        productName="Backbone"
        collapsed={collapsed}
        onCollapsedChange={() => {}}
        mobileOpen={false}
        onMobileOpenChange={() => {}}
      >
        <AppSidebarGroup>
          <AppSidebarItem href="/" label="Dashboard" icon={LayoutDashboardIcon} />
        </AppSidebarGroup>
      </AppSidebar>
    );
    const { rerender } = render(<Rail collapsed />);
    const dashboard = within(screen.getByRole("navigation")).getByRole("link", { name: "Dashboard" });
    act(() => dashboard.focus());
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Dashboard");
    // Expand, move focus away while expanded (Radix reports no close then),
    // and collapse again: the old open state must not carry over.
    rerender(<Rail collapsed={false} />);
    act(() => dashboard.blur());
    rerender(<Rail collapsed />);
    expect(document.activeElement).not.toBe(dashboard);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});

describe("AppSidebar second review follow-ups", () => {
  it("mounts each item and slot once while the Sheet is open", async () => {
    const itemRef = { current: null as HTMLAnchorElement | null };
    const Tour = ({ open }: { open: boolean }) => (
      <AppSidebar
        productName="Gatekeeper"
        collapsed={false}
        onCollapsedChange={() => {}}
        mobileOpen={open}
        onMobileOpenChange={() => {}}
        belowBrand={<span data-testid="slot">Mode</span>}
      >
        <AppSidebarGroup>
          <AppSidebarItem ref={itemRef} href="/people" label="People" icon={UsersIcon} data-tour="nav-people" />
        </AppSidebarGroup>
      </AppSidebar>
    );
    const { rerender } = render(<Tour open={false} />);
    expect(itemRef.current?.closest("aside")).not.toBeNull();
    rerender(<Tour open />);
    const tagged = document.querySelectorAll('[data-tour="nav-people"]');
    expect(tagged).toHaveLength(1);
    expect(tagged[0].closest('[role="dialog"]')).not.toBeNull();
    expect(itemRef.current).toBe(tagged[0]);
    expect(document.querySelectorAll('[data-testid="slot"]')).toHaveLength(1);
    rerender(<Tour open={false} />);
    expect(itemRef.current?.closest("aside")).not.toBeNull();
  });

  it("keeps a callback ref attached across re-renders", () => {
    const ref = vi.fn();
    const Bar = ({ collapsed }: { collapsed: boolean }) => (
      <AppSidebar
        ref={ref}
        productName="Backbone"
        collapsed={collapsed}
        onCollapsedChange={() => {}}
        mobileOpen={false}
        onMobileOpenChange={() => {}}
      />
    );
    const { rerender } = render(<Bar collapsed={false} />);
    rerender(<Bar collapsed />);
    rerender(<Bar collapsed={false} />);
    expect(ref).toHaveBeenCalledTimes(1);
    expect(ref.mock.calls[0][0]).toBeInstanceOf(HTMLElement);
  });

  it("keeps the Sheet open on a modified click on the brand", async () => {
    const onOpenChange = vi.fn();
    render(<Harness brandLink={<a href="/" />} onOpenChange={onOpenChange} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    const home = within(screen.getByRole("dialog")).getByRole("link", { name: "Backbone" });
    fireEvent.click(home, { metaKey: true });
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("says it is loading as live text, not only as a label", () => {
    render(
      <AppSidebar
        productName="Backbone"
        collapsed={false}
        onCollapsedChange={() => {}}
        mobileOpen={false}
        onMobileOpenChange={() => {}}
        loading
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading navigation");
  });
});

describe("AppSidebar third review follow-ups", () => {
  it("draws nothing for a group whose items are an empty Fragment", () => {
    const isAdmin = false;
    render(
      <AppSidebar productName="B" collapsed={false} onCollapsedChange={() => {}} mobileOpen={false} onMobileOpenChange={() => {}}>
        <AppSidebarGroup heading="Admin">
          <>{isAdmin && <AppSidebarItem href="/admin" label="Users" icon={UsersIcon} />}</>
        </AppSidebarGroup>
      </AppSidebar>,
    );
    expect(screen.queryByText("Admin")).toBeNull();
    expect(screen.getByRole("navigation").querySelector("ul")).toBeNull();
  });
});
