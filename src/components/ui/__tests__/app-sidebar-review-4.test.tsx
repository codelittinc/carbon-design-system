import { fireEvent, render, screen, within } from "@testing-library/react";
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
