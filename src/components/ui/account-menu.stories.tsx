import type { Meta, StoryObj } from "@storybook/react";
import {
  AccountMenu,
  AccountMenuItem,
  AccountMenuSeparator,
  AccountMenuThemeItem,
} from "./account-menu";

/**
 * The signed-in person's avatar in an app header, with Profile, the theme and
 * Sign out under it. Hover, focus, Space or ArrowDown open it.
 */
const meta: Meta<typeof AccountMenu> = {
  title: "UI/AccountMenu",
  component: AccountMenu,
  args: { name: "Kaio Magalhaes", email: "kaio@example.com" },
  render: (args) => (
    <div className="flex h-64 justify-end bg-surface p-4">
      <AccountMenu {...args}>
        <AccountMenuItem asChild>
          <a href="#profile">Profile</a>
        </AccountMenuItem>
        <AccountMenuThemeItem />
        <AccountMenuSeparator />
        <AccountMenuItem onClick={() => {}}>Sign out</AccountMenuItem>
      </AccountMenu>
    </div>
  ),
};
export default meta;

type Story = StoryObj<typeof AccountMenu>;

export const Default: Story = {};

/** The avatar is the link to the account page; hover opens the menu. */
export const AvatarLinksToProfile: Story = { args: { link: <a href="#profile" /> } };

export const OnTheAccountPage: Story = { args: { link: <a href="#profile" />, active: true } };

export const WithName: Story = { args: { showName: true } };

export const EmailOnly: Story = { args: { name: null } };

/** Storybook opens in dark; this pins the light theme. */
export const Light: Story = { parameters: { themes: { themeOverride: "light" } } };
