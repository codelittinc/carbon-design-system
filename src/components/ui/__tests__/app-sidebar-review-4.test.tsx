import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppSidebar } from "../app-sidebar";
import { AppSidebarGroup, AppSidebarItem, AppSidebarTrigger } from "../app-sidebar-parts";
import { UsersIcon } from "../icons";

// Follow-ups from the fourth review of PR #103.

afterEach(() => {
  vi.restoreAllMocks();
});

function Phone({ onOpenChange = () => {} }: { onOpenChange?: (open: boolean) => void }) {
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
        brandLink={<a href="/" data-tour="home" />}
        collapsed={false}
        onCollapsedChange={() => {}}
        mobileOpen={open}
        onMobileOpenChange={change}
      >
        <AppSidebarGroup>
          <AppSidebarItem href="https://docs.example.com" target="_blank" label="Docs" icon={UsersIcon} />
          <AppSidebarItem href="/people" label="People" icon={UsersIcon} />
        </AppSidebarGroup>
      </AppSidebar>
    </>
  );
}

describe("AppSidebar fourth review follow-ups", () => {
  it("mounts the brand link once while the Sheet is open", async () => {
    render(<Phone />);
    expect(document.querySelectorAll('[data-tour="home"]')).toHaveLength(1);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    const tagged = document.querySelectorAll('[data-tour="home"]');
    expect(tagged).toHaveLength(1);
    expect(tagged[0].closest('[role="dialog"]')).not.toBeNull();
  });

  it("keeps the Sheet open for a target=_blank item", async () => {
    const onOpenChange = vi.fn();
    render(<Phone onOpenChange={onOpenChange} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Docs" }));
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("hides the Sheet's overlay at md, as it does the panel", async () => {
    render(<Phone />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    const overlay = document.querySelector(".fixed.inset-0[data-state]");
    expect(overlay).toHaveClass("md:hidden");
  });

  it("draws nothing for a group whose only child is a stray 0", () => {
    const links: string[] = [];
    render(
      <AppSidebar productName="B" collapsed={false} onCollapsedChange={() => {}} mobileOpen={false} onMobileOpenChange={() => {}}>
        <AppSidebarGroup heading="Admin">
          {links.length && links.map((l) => <AppSidebarItem key={l} href={l} label={l} icon={UsersIcon} />)}
        </AppSidebarGroup>
      </AppSidebar>,
    );
    expect(screen.queryByText("Admin")).toBeNull();
    expect(screen.queryByText("0")).toBeNull();
  });

  it("keeps an aria-expanded the app sets on the trigger", () => {
    render(<AppSidebarTrigger onMobileOpenChange={() => {}} aria-expanded />);
    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveAttribute("aria-expanded", "true");
  });
});

describe("AppSidebar fifth review follow-ups", () => {
  const desktop = () =>
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: true,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );

  it("keeps the visible aside's items when mobileOpen turns on at desktop width", () => {
    desktop();
    const onOpenChange = vi.fn();
    const Bar = ({ open }: { open: boolean }) => (
      <AppSidebar productName="B" collapsed={false} onCollapsedChange={() => {}} mobileOpen={open} onMobileOpenChange={onOpenChange}>
        <AppSidebarGroup>
          <AppSidebarItem href="/people" label="People" icon={UsersIcon} />
        </AppSidebarGroup>
      </AppSidebar>
    );
    const { rerender } = render(<Bar open={false} />);
    const link = screen.getByRole("link", { name: "People" });
    link.focus();
    rerender(<Bar open />);
    expect(screen.getByRole("link", { name: "People" })).toBe(link);
    expect(link).toHaveFocus();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps the Sheet open for a target=_blank brand link", async () => {
    const onOpenChange = vi.fn();
    function Blank() {
      const [open, setOpen] = useState(false);
      const change = (next: boolean) => {
        onOpenChange(next);
        setOpen(next);
      };
      return (
        <>
          <AppSidebarTrigger onMobileOpenChange={change} />
          <AppSidebar
            productName="Backbone"
            brandLink={<a href="https://portal.example.com" target="_blank" />}
            collapsed={false}
            onCollapsedChange={() => {}}
            mobileOpen={open}
            onMobileOpenChange={change}
          />
        </>
      );
    }
    render(<Blank />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Backbone" }));
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("hides an item's extra content in the rail, where only the icon fits", () => {
    const Bar = ({ collapsed }: { collapsed: boolean }) => (
      <AppSidebar productName="B" collapsed={collapsed} onCollapsedChange={() => {}} mobileOpen={false} onMobileOpenChange={() => {}}>
        <AppSidebarGroup>
          <AppSidebarItem href="/tickets" label="Tickets" icon={UsersIcon}>
            <span>12</span>
          </AppSidebarItem>
        </AppSidebarGroup>
      </AppSidebar>
    );
    const { rerender } = render(<Bar collapsed={false} />);
    expect(screen.getByText("12")).toBeInTheDocument();
    rerender(<Bar collapsed />);
    expect(screen.queryByText("12")).toBeNull();
  });

  it("skips a hidden control when moving focus into the aside after a resize", async () => {
    const user = userEvent.setup();
    function Resize() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <AppSidebarTrigger onMobileOpenChange={setOpen} />
          <AppSidebar
            productName="B"
            collapsed
            onCollapsedChange={() => {}}
            mobileOpen={open}
            onMobileOpenChange={setOpen}
            belowBrand={<button type="button">Mode</button>}
          >
            <AppSidebarGroup>
              <AppSidebarItem href="/people" label="People" icon={UsersIcon} />
            </AppSidebarGroup>
          </AppSidebar>
        </>
      );
    }
    render(<Resize />);
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    await user.click(trigger);
    trigger.setAttribute("disabled", "");
    // jsdom has no CSS: make the rail's slot button refuse focus, as a
    // display:none one does in a browser.
    const focus = HTMLElement.prototype.focus;
    vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement, options) {
      if (this.textContent === "Mode") return;
      focus.call(this, options);
    });
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Mode", hidden: true }).parentElement).toHaveClass("hidden");
    expect(screen.getByRole("link", { name: "People" })).toHaveFocus();
  });
});

describe("AppSidebar sixth review follow-ups", () => {
  it("hydrates without a mismatch when the app starts with mobileOpen at desktop width", () => {
    const ui = (
      <AppSidebar
        productName="B"
        brandLink={<a href="/" />}
        collapsed={false}
        onCollapsedChange={() => {}}
        mobileOpen
        onMobileOpenChange={() => {}}
      >
        <AppSidebarGroup>
          <AppSidebarItem href="/people" label="People" icon={UsersIcon} />
        </AppSidebarGroup>
      </AppSidebar>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(ui);
    document.body.appendChild(container);
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({ matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList,
    );
    // React 19 reports a hydration mismatch here, not on console.error.
    const onRecoverableError = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      root = hydrateRoot(container, ui, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(within(container).getByRole("link", { name: "People" })).toBeInTheDocument();
    act(() => root?.unmount());
    container.remove();
  });

  it("keeps an aria-current the app passes on a plain item", () => {
    render(
      <AppSidebar productName="B" collapsed={false} onCollapsedChange={() => {}} mobileOpen={false} onMobileOpenChange={() => {}}>
        <AppSidebarGroup>
          <AppSidebarItem href="/people" label="People" icon={UsersIcon} aria-current="location" />
        </AppSidebarGroup>
      </AppSidebar>,
    );
    expect(screen.getByRole("link", { name: "People" })).toHaveAttribute("aria-current", "location");
  });
});

describe("AppSidebar seventh review follow-ups", () => {
  it("hands focus to the toggle when collapsing hides a focused slot control", () => {
    const Bar = ({ collapsed }: { collapsed: boolean }) => (
      <AppSidebar
        productName="B"
        collapsed={collapsed}
        onCollapsedChange={() => {}}
        mobileOpen={false}
        onMobileOpenChange={() => {}}
        belowBrand={<button type="button">Mode</button>}
      />
    );
    const { rerender } = render(<Bar collapsed={false} />);
    screen.getByRole("button", { name: "Mode" }).focus();
    rerender(<Bar collapsed />);
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toHaveFocus();
  });
});

describe("AppSidebar eighth review follow-ups", () => {
  it("renders an item outside a group as just its link, with no stray list item", () => {
    const { container } = render(<AppSidebarItem href="/x" label="X" icon={UsersIcon} />);
    expect(container.querySelector("li")).toBeNull();
    expect(screen.getByRole("link", { name: "X" })).toBeInTheDocument();
  });

  it("runs an onClick passed to the trigger, which can cancel opening", async () => {
    const onMobileOpenChange = vi.fn();
    const { rerender } = render(<AppSidebarTrigger onMobileOpenChange={onMobileOpenChange} onClick={() => {}} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    expect(onMobileOpenChange).toHaveBeenCalledWith(true);
    onMobileOpenChange.mockClear();
    rerender(<AppSidebarTrigger onMobileOpenChange={onMobileOpenChange} onClick={(e) => e.preventDefault()} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Open navigation" }));
    expect(onMobileOpenChange).not.toHaveBeenCalled();
  });
});
