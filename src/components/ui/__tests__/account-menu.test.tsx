import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as barrel from "@/index";
import {
  AccountMenu,
  AccountMenuItem,
  AccountMenuSeparator,
  AccountMenuThemeItem,
} from "../account-menu";
import { ThemeProvider } from "../theme";

afterEach(() => {
  vi.useRealTimers();
});

function renderMenu(props: Partial<React.ComponentProps<typeof AccountMenu>> = {}, onSignOut = vi.fn()) {
  render(
    <ThemeProvider initialTheme="dark" persist={false}>
      <AccountMenu name="Kaio Magalhaes" email="kaio@example.com" {...props}>
        <AccountMenuItem asChild>
          <a href="/profile">Profile</a>
        </AccountMenuItem>
        <AccountMenuThemeItem />
        <AccountMenuSeparator />
        <AccountMenuItem onClick={onSignOut}>Sign out</AccountMenuItem>
      </AccountMenu>
      <button type="button">Elsewhere</button>
    </ThemeProvider>,
  );
  return { onSignOut };
}

const trigger = () => screen.getByRole("button", { name: "Account: Kaio Magalhaes" });
const menu = () => screen.queryByRole("group", { name: "Account menu" });

describe("AccountMenu", () => {
  it("is exported from the package root", () => {
    expect(barrel.AccountMenu).toBe(AccountMenu);
    expect(barrel.AccountMenuItem).toBe(AccountMenuItem);
    expect(barrel.AccountMenuThemeItem).toBe(AccountMenuThemeItem);
    expect(barrel.AccountMenuSeparator).toBe(AccountMenuSeparator);
  });

  it("shows only the avatar, labelled with the person, until opened", () => {
    renderMenu();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveAttribute("aria-haspopup", "true");
    expect(trigger()).toHaveTextContent("KM");
    expect(screen.queryByText("Kaio Magalhaes")).toBeNull();
    expect(menu()).toBeNull();
  });

  it("opens on hover with the name and email, and closes after the pointer leaves", () => {
    vi.useFakeTimers();
    renderMenu();
    fireEvent.mouseEnter(trigger().parentElement!.parentElement!);
    expect(menu()).not.toBeNull();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Kaio Magalhaes")).toBeInTheDocument();
    expect(screen.getByText("kaio@example.com")).toBeInTheDocument();

    fireEvent.mouseLeave(trigger().parentElement!.parentElement!);
    expect(menu()).not.toBeNull();
    act(() => vi.advanceTimersByTime(200));
    expect(menu()).toBeNull();
  });

  it("stays open when the pointer moves from the avatar into the menu", () => {
    vi.useFakeTimers();
    renderMenu();
    const root = trigger().parentElement!.parentElement!;
    fireEvent.mouseEnter(root);
    fireEvent.mouseLeave(root);
    fireEvent.mouseEnter(root);
    act(() => vi.advanceTimersByTime(500));
    expect(menu()).not.toBeNull();
  });

  it("opens on a click (a tap) when there is no link, and a second click keeps it open", async () => {
    const user = userEvent.setup();
    renderMenu();
    fireEvent.click(trigger());
    expect(menu()).not.toBeNull();
    // With a mouse, hover opened it first: the click must not close it again.
    await user.click(trigger());
    expect(menu()).not.toBeNull();
  });

  it("opens on keyboard focus, and Space or ArrowDown move into the first row", async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.tab();
    expect(trigger()).toHaveFocus();
    expect(menu()).not.toBeNull();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("link", { name: "Profile" })).toHaveFocus();
  });

  it("closes on Escape and gives focus back to the avatar without reopening", async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.tab();
    await user.keyboard(" ");
    expect(screen.getByRole("link", { name: "Profile" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(menu()).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it("closes when focus leaves it", async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.tab();
    expect(menu()).not.toBeNull();
    // Profile, the theme row, Sign out, then out to the next control.
    await user.tab();
    await user.tab();
    await user.tab();
    expect(menu()).not.toBeNull();
    await user.tab();
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
    expect(menu()).toBeNull();
  });

  it("closes on a click outside", () => {
    renderMenu();
    fireEvent.click(trigger());
    expect(menu()).not.toBeNull();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Elsewhere" }));
    expect(menu()).toBeNull();
  });

  it("runs a row's onClick and closes", () => {
    const { onSignOut } = renderMenu();
    fireEvent.click(trigger());
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
  });

  it("stays open when a row's onClick prevents default", () => {
    renderMenu({}, vi.fn((e: React.MouseEvent) => e.preventDefault()));
    fireEvent.click(trigger());
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(menu()).not.toBeNull();
  });

  it("closes after a router link row, which prevents default to navigate itself", () => {
    const navigate = vi.fn((e: React.MouseEvent) => e.preventDefault());
    render(
      <AccountMenu name="Kaio Magalhaes">
        <AccountMenuItem asChild>
          <a href="/profile" onClick={navigate}>
            Profile
          </a>
        </AccountMenuItem>
      </AccountMenu>,
    );
    fireEvent.click(trigger());
    fireEvent.click(screen.getByRole("link", { name: "Profile" }));
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
  });

  it("keeps a link row a link, with the row's classes", () => {
    renderMenu();
    fireEvent.click(trigger());
    const profile = screen.getByRole("link", { name: "Profile" });
    expect(profile).toHaveAttribute("href", "/profile");
    expect(profile.className).toContain("rounded-md");
  });

  it("makes the avatar the given link, which hover opens and a click follows", () => {
    renderMenu({ link: <a href="/profile" /> });
    const avatar = screen.getByRole("link", { name: "Account: Kaio Magalhaes" });
    expect(avatar).toHaveAttribute("href", "/profile");
    expect(avatar).toHaveAttribute("aria-haspopup", "true");
    expect(avatar).toHaveTextContent("KM");
    fireEvent.mouseEnter(avatar.parentElement!.parentElement!);
    expect(menu()).not.toBeNull();
  });

  it("marks the account page with the accent ring", () => {
    renderMenu({ active: true });
    expect(trigger()).toHaveAttribute("data-active", "true");
  });

  it("shows the name beside the avatar when asked", () => {
    renderMenu({ showName: true });
    expect(trigger()).toHaveTextContent("Kaio Magalhaes");
  });

  it("names the account by email when there is no name", () => {
    render(
      <AccountMenu email="kaio@example.com">
        <AccountMenuItem>Sign out</AccountMenuItem>
      </AccountMenu>,
    );
    const avatar = screen.getByRole("button", { name: "Account: kaio@example.com" });
    fireEvent.click(avatar);
    // The heading is the email, not repeated under itself.
    expect(screen.getAllByText("kaio@example.com")).toHaveLength(1);
  });

  it("lines the menu up with the avatar's end by default", () => {
    renderMenu();
    fireEvent.click(trigger());
    expect(menu()!.className).toContain("right-0");
  });

  it("lines the menu up with the avatar's start when asked", () => {
    renderMenu({ align: "start" });
    fireEvent.click(trigger());
    expect(menu()!.className).toContain("left-0");
  });

  describe("AccountMenuThemeItem", () => {
    it("switches the theme, says what a click does, and leaves the menu open", () => {
      renderMenu();
      fireEvent.click(trigger());
      const row = screen.getByRole("button", { name: "Light mode" });
      fireEvent.click(row);
      expect(screen.getByRole("button", { name: "Dark mode" })).toBeInTheDocument();
      expect(document.documentElement.classList.contains("light")).toBe(true);
      expect(menu()).not.toBeNull();
    });
  });
});
