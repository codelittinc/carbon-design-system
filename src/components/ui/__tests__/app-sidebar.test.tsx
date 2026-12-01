import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppSidebar, type AppSidebarProps } from "../app-sidebar";
import { AppSidebarGroup, AppSidebarItem } from "../app-sidebar-parts";
import { LayoutDashboardIcon, SettingsIcon, UsersIcon } from "../icons";

afterEach(() => {
  vi.restoreAllMocks();
});

function Sidebar(props: Partial<AppSidebarProps>) {
  return (
    <AppSidebar
      productName="Gatekeeper"
      collapsed={false}
      onCollapsedChange={() => {}}
      mobileOpen={false}
      onMobileOpenChange={() => {}}
      {...props}
    />
  );
}

function Groups({ activePeople = false }: { activePeople?: boolean }) {
  return (
    <>
      <AppSidebarGroup heading="Track">
        <AppSidebarItem href="/" label="Overview" icon={LayoutDashboardIcon} active />
        <AppSidebarItem href="/people" label="People" icon={UsersIcon} active={activePeople} />
      </AppSidebarGroup>
      <AppSidebarGroup heading="Manage">
        <AppSidebarItem href="/settings" label="Settings" icon={SettingsIcon} />
      </AppSidebarGroup>
    </>
  );
}

/** A server component's child as React Flight hands it over: a lazy reference. */
function lazy(value: ReactElement): ReactElement {
  const payload = { status: "fulfilled", value, then: (resolve: (v: unknown) => void) => resolve(value) };
  return {
    $$typeof: Symbol.for("react.lazy"),
    _payload: payload,
    _init: (p: typeof payload) => p.value,
  } as unknown as ReactElement;
}

describe("AppSidebar items", () => {
  it("styles the app's own link with asChild and keeps its props (7)", async () => {
    const onClick = vi.fn((e: React.MouseEvent) => e.preventDefault());
    const { container } = render(
      <Sidebar>
        <AppSidebarGroup>
          <AppSidebarItem asChild label="People" icon={UsersIcon}>
            <a href="/people" data-tour="nav-people" onClick={onClick} />
          </AppSidebarItem>
        </AppSidebarGroup>
      </Sidebar>,
    );
    expect(container.querySelectorAll("a")).toHaveLength(1);
    const link = screen.getByRole("link", { name: "People" });
    expect(link).toHaveAttribute("href", "/people");
    expect(link).toHaveAttribute("data-tour", "nav-people");
    expect(link).toHaveClass("text-xs", "font-medium", "rounded-md", "px-2.5", "py-1.5", "text-text-secondary");
    await userEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("slots onto a lazy child, for an item and for the brand link (9)", () => {
    render(
      <Sidebar brandLink={lazy(<a href="/" />)}>
        <AppSidebarGroup>
          <AppSidebarItem asChild label="People" icon={UsersIcon}>
            {lazy(<a href="/people" />)}
          </AppSidebarItem>
        </AppSidebarGroup>
      </Sidebar>,
    );
    expect(screen.getByRole("link", { name: "People" })).toHaveAttribute("href", "/people");
    expect(screen.getByRole("link", { name: "Gatekeeper" })).toHaveAttribute("href", "/");
  });

  it("marks only the active item as the current page (5, 29)", () => {
    render(<Sidebar><Groups /></Sidebar>);
    const active = screen.getByRole("link", { name: "Overview" });
    expect(active).toHaveAttribute("aria-current", "page");
    expect(active).toHaveClass("bg-accent-muted", "text-accent-text");
    expect(active.querySelector("svg")).toHaveClass("text-accent-text");
    const inactive = screen.getByRole("link", { name: "People" });
    expect(inactive).not.toHaveAttribute("aria-current");
    expect(inactive).toHaveClass("hover:bg-surface-overlay", "hover:text-text-primary");
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("marks both items when the app passes two active ones (35)", () => {
    render(<Sidebar><Groups activePeople /></Sidebar>);
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "People" })).toHaveAttribute("aria-current", "page");
  });

  it("hides every icon from assistive tech (32)", () => {
    render(<Sidebar><Groups /></Sidebar>);
    for (const icon of screen.getByRole("navigation").querySelectorAll("svg")) {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("renders on its own, outside AppSidebar, with no tooltip", async () => {
    render(
      <ul>
        <AppSidebarItem href="/people" label="People" icon={UsersIcon} />
      </ul>,
    );
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "People" })).toHaveFocus();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});

describe("AppSidebar groups", () => {
  it("labels each list by its heading when expanded (10)", () => {
    render(<Sidebar><Groups /></Sidebar>);
    expect(screen.getByRole("list", { name: "Track" })).toBeInTheDocument();
    const heading = screen.getByText("Track");
    expect(heading).toHaveClass("text-[10px]", "uppercase", "tracking-widest", "text-text-secondary");
    expect(document.querySelector(".h-px")).toBeNull();
  });

  it("swaps the heading for a divider in the rail, keeping the list's name (10)", () => {
    render(<Sidebar collapsed><Groups /></Sidebar>);
    expect(screen.getByRole("list", { name: "Track" })).toBeInTheDocument();
    expect(screen.getByText("Track")).toHaveClass("sr-only");
    expect(document.querySelectorAll(".h-px.w-6")).toHaveLength(2);
  });

  it.each([["an empty string", ""], ["null", null]])(
    "draws neither heading nor divider for %s (11)",
    (_, heading) => {
      for (const collapsed of [false, true]) {
        const { unmount } = render(
          <Sidebar collapsed={collapsed}>
            <AppSidebarGroup heading={heading}>
              <AppSidebarItem href="/" label="Overview" icon={LayoutDashboardIcon} />
            </AppSidebarGroup>
          </Sidebar>,
        );
        const nav = screen.getByRole("navigation");
        expect(nav.querySelector("p")).toBeNull();
        expect(nav.querySelector(".h-px")).toBeNull();
        expect(within(nav).getByRole("list")).not.toHaveAttribute("aria-labelledby");
        unmount();
      }
    },
  );

  it("draws nothing for a group with no items (12)", () => {
    for (const collapsed of [false, true]) {
      const { unmount } = render(
        <Sidebar collapsed={collapsed}>
          <AppSidebarGroup heading="Reports">{[]}</AppSidebarGroup>
          <AppSidebarGroup heading="Admin">{false}</AppSidebarGroup>
        </Sidebar>,
      );
      expect(screen.getByRole("navigation")).toBeEmptyDOMElement();
      unmount();
    }
  });

  it("still draws the brand, nav and toggle with no groups at all (13)", () => {
    render(<Sidebar />);
    expect(screen.getByText("Gatekeeper")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Primary navigation" })).toBeEmptyDOMElement();
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeInTheDocument();
  });
});

function Controlled({ onChange }: { onChange: (collapsed: boolean) => void }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <Sidebar
      collapsed={collapsed}
      onCollapsedChange={(next) => {
        onChange(next);
        setCollapsed(next);
      }}
    >
      <Groups />
    </Sidebar>
  );
}

describe("AppSidebar collapse", () => {
  it("asks the app to collapse and waits for the prop (14)", async () => {
    const onCollapsedChange = vi.fn();
    render(<Sidebar onCollapsedChange={onCollapsedChange}><Groups /></Sidebar>);
    const aside = screen.getByRole("complementary");
    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(onCollapsedChange).toHaveBeenCalledTimes(1);
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(aside).toHaveClass("w-[var(--sidebar-width)]");
  });

  it("returns to where it started after two clicks (14, 15, 16)", async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const aside = screen.getByRole("complementary");
    const toggle = screen.getByRole("button", { name: "Collapse sidebar" });
    expect(toggle).toHaveAttribute("type", "button");
    expect(toggle).toHaveClass("text-text-muted", "border-t");

    await userEvent.click(toggle);
    expect(aside).toHaveClass("w-[var(--sidebar-collapsed-width)]");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBe(toggle);
    expect(screen.getByRole("link", { name: "People" })).toHaveClass("justify-center", "px-0");

    await userEvent.click(toggle);
    expect(aside).toHaveClass("w-[var(--sidebar-width)]");
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBe(toggle);
    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it("never touches storage, cookies or the URL (17)", async () => {
    const getItem = vi.spyOn(Storage.prototype, "getItem");
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const cookie = vi.spyOn(document, "cookie", "set");
    const pushState = vi.spyOn(history, "pushState");
    const replaceState = vi.spyOn(history, "replaceState");
    render(<Controlled onChange={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    await userEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    for (const spy of [getItem, setItem, cookie, pushState, replaceState]) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
