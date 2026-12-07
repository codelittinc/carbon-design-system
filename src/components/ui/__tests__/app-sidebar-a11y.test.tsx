import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppSidebar, type AppSidebarProps } from "../app-sidebar";
import { AppSidebarGroup, AppSidebarItem } from "../app-sidebar-parts";
import { LayoutDashboardIcon, UsersIcon } from "../icons";

function Sidebar(props: Partial<AppSidebarProps>) {
  return (
    <AppSidebar
      productName="Gatekeeper"
      collapsed={false}
      onCollapsedChange={() => {}}
      mobileOpen={false}
      onMobileOpenChange={() => {}}
      {...props}
    >
      <AppSidebarGroup heading="Track">
        <AppSidebarItem href="/" label="Overview" icon={LayoutDashboardIcon} active />
        <AppSidebarItem href="/people" label="People" icon={UsersIcon} />
      </AppSidebarGroup>
    </AppSidebar>
  );
}

describe("AppSidebar layout", () => {
  it("is a fixed left aside at the sidebar width, with the app's class last (1, 6)", () => {
    render(<Sidebar className="top-16 h-[calc(100dvh-4rem)]" />);
    const aside = screen.getByRole("complementary");
    expect(aside).toHaveClass("fixed", "left-0", "bg-surface", "border-r", "border-border-subtle", "hidden", "md:flex");
    expect(aside).toHaveClass("w-[var(--sidebar-width)]", "top-16", "h-[calc(100dvh-4rem)]");
    expect(aside).not.toHaveClass("top-0", "h-dvh");
  });

  it("draws the brand row with ProductMark at header height (2, 4)", () => {
    const { rerender } = render(<Sidebar />);
    const brand = screen.getByText("Gatekeeper").closest("div")!;
    expect(brand).toHaveClass("h-[var(--header-height)]", "border-b");
    expect(screen.getByText("Gatekeeper")).not.toHaveClass("sr-only");
    rerender(<Sidebar collapsed />);
    expect(screen.getByText("Gatekeeper")).toHaveClass("sr-only");
    expect(screen.getByText("G")).toHaveClass("bg-accent-solid");
  });
});

describe("AppSidebar accessibility", () => {
  it("has one nav landmark named Primary navigation (28)", () => {
    render(<Sidebar />);
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Primary navigation" })).not.toHaveAttribute("aria-busy");
  });

  it("keeps each label as screen-reader text in the rail (30)", () => {
    render(<Sidebar collapsed />);
    const link = screen.getByRole("link", { name: "People" });
    expect(within(link).getByText("People")).toHaveClass("sr-only");
  });

  it("shows the label in a tooltip on keyboard focus in the rail only (30)", async () => {
    const { rerender } = render(<Sidebar collapsed />);
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveFocus();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Overview");

    // Expanding swaps the content out without remounting the focused link.
    const link = screen.getByRole("link", { name: "Overview" });
    rerender(<Sidebar />);
    expect(screen.getByRole("link", { name: "Overview" })).toBe(link);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await userEvent.tab();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("tabs through brand, under-brand slot, items, then the toggle (31)", async () => {
    render(<Sidebar brandLink={<a href="/" />} belowBrand={<button type="button">Mode</button>} />);
    const order = ["Gatekeeper", "Mode", "Overview", "People", "Collapse sidebar"];
    for (const name of order) {
      await userEvent.tab();
      expect(document.activeElement).toHaveAccessibleName(name);
    }
  });

  it("makes the brand a link only when the app passes one (36)", () => {
    const { rerender } = render(<Sidebar />);
    expect(screen.queryByRole("link", { name: "Gatekeeper" })).not.toBeInTheDocument();
    rerender(<Sidebar brandLink={<a href="/" />} />);
    const brand = screen.getByRole("link", { name: "Gatekeeper" });
    expect(brand).toHaveAttribute("href", "/");
    expect(brand).toHaveClass("h-[var(--header-height)]", "focus-visible:ring-inset");
    // Still named in the rail, from ProductMark's screen-reader text.
    rerender(<Sidebar collapsed brandLink={<a href="/" />} />);
    expect(screen.getByRole("link", { name: "Gatekeeper" })).toBeInTheDocument();
  });

  it("lets every label be overridden (33)", () => {
    const labels = {
      navLabel: "Navegación principal",
      loadingLabel: "Cargando navegación",
      collapseLabel: "Contraer barra lateral",
      expandLabel: "Expandir barra lateral",
    };
    const { rerender } = render(<Sidebar {...labels} />);
    expect(screen.getByRole("navigation", { name: labels.navLabel })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: labels.collapseLabel })).toBeInTheDocument();
    rerender(<Sidebar {...labels} collapsed loading />);
    expect(screen.getByRole("button", { name: labels.expandLabel })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: labels.loadingLabel })).toBeInTheDocument();
  });
});

describe("AppSidebar slots and loading", () => {
  it("shows the under-brand slot only when expanded, and never the phone-only slot (18, 19)", () => {
    const { rerender } = render(<Sidebar belowBrand={<span>Mode switch</span>} sheetOnly={<span>Period</span>} />);
    const aside = screen.getByRole("complementary");
    const slot = within(aside).getByText("Mode switch");
    expect(slot.compareDocumentPosition(screen.getByRole("navigation"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.queryByText("Period")).not.toBeInTheDocument();
    // Hidden in the rail, not unmounted, so the slot's own state survives.
    rerender(<Sidebar collapsed belowBrand={<span>Mode switch</span>} />);
    expect(screen.getByText("Mode switch")).toBe(slot);
    expect(slot.parentElement).toHaveClass("hidden");
  });

  it("shows skeleton rows instead of links while loading (26)", () => {
    render(<Sidebar loading />);
    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    expect(nav).toHaveAttribute("aria-busy", "true");
    const status = within(nav).getByRole("status", { name: "Loading navigation" });
    const rows = status.querySelectorAll(".animate-pulse");
    expect(rows).toHaveLength(6);
    for (const row of rows) {
      expect(row).toHaveAttribute("aria-hidden", "true");
      expect(row).toHaveClass("h-7", "w-full");
    }
    expect(within(nav).queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Gatekeeper")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeInTheDocument();
  });

  it("sizes the skeleton rows to the rail's width when collapsed (27)", () => {
    render(<Sidebar loading collapsed />);
    for (const row of screen.getByRole("status").querySelectorAll(".animate-pulse")) {
      expect(row).toHaveClass("w-full");
    }
  });
});

describe("AppSidebar source", () => {
  it("never imports from next or reads the URL (8)", () => {
    const sources = import.meta.glob("../app-sidebar*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
    const files = Object.entries(sources).filter(([path]) => !path.endsWith(".stories.tsx"));
    expect(files.length).toBe(3);
    for (const [, source] of files) {
      expect(source).not.toMatch(/from\s+["']next/);
      expect(source).not.toMatch(/window\.location|localStorage|document\.cookie/);
    }
  });
});
