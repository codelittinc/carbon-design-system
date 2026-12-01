import type { Meta, StoryObj } from "@storybook/react";
import { Avatar } from "./avatar";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Monogram } from "./monogram";
import { ProductMark } from "./product-mark";

/**
 * A person's photo or initials. Person means Avatar; a third-party tool or a
 * non-app record means Monogram; a Carbon app's own brand means ProductMark.
 */
const meta: Meta<typeof Avatar> = {
  title: "UI/Avatar",
  component: Avatar,
  args: { name: "Kaio Magalhaes" },
};
export default meta;

type Story = StoryObj<typeof Avatar>;

// Data URIs with an explicit size, so no story needs the network and every
// browser reports a natural width once the photo has loaded.
const PHOTO =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'><rect width='96' height='96' fill='%2364748b'/><circle cx='48' cy='38' r='18' fill='%23e2e8f0'/><ellipse cx='48' cy='92' rx='32' ry='26' fill='%23e2e8f0'/></svg>";
const PHOTO_2 =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'><rect width='96' height='96' fill='%230f766e'/><circle cx='48' cy='38' r='18' fill='%23ccfbf1'/><ellipse cx='48' cy='92' rx='32' ry='26' fill='%23ccfbf1'/></svg>";
const BROKEN = "https://example.invalid/missing.png";
const SIZES = ["xs", "sm", "md", "lg"] as const;

export const Default: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      {SIZES.map((size) => (
        <Avatar key={size} {...args} size={size} />
      ))}
    </div>
  ),
};

/** Tokens are scoped to the theme class, so one canvas shows both themes. */
export const SizesInBothThemes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {["dark", "light"].map((theme) => (
        <div key={theme} className={`${theme} flex flex-col gap-3 rounded-lg bg-bg p-4`}>
          {SIZES.map((size) => (
            <div key={size} className="flex items-center gap-3">
              <Avatar name="Kaio Magalhaes" size={size} />
              <Avatar name="Kaio Magalhaes" src={PHOTO} size={size} />
              <Avatar size={size} />
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
};

/** Storybook opens in dark; this pins the light theme. */
export const Light: Story = {
  ...Default,
  parameters: { themes: { themeOverride: "light" } },
};

export const WithPhoto: Story = { args: { src: PHOTO } };
export const BrokenPhoto: Story = { args: { src: BROKEN } };
export const NullPhoto: Story = { args: { src: null } };
export const OneWordName: Story = { args: { name: "Cher" } };
export const ThreeWordName: Story = { args: { name: "Mary Ann Smith" } };

export const EmailOnly: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar name={null} email="kaio.magalhaes@codelitt.com" />
      <Avatar name={null} email="kaio@codelitt.com" />
    </div>
  ),
};

/** CarbonOS passes `name ?? email`, so the name can be an address. */
export const NameIsEmail: Story = { args: { name: "kaio@codelitt.com" } };

export const NonLatinNames: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {["Иван Петров", "山田太郎", "élise", "élise"].map((name) => (
        <Avatar key={name} name={name} />
      ))}
    </div>
  ),
};

export const Punctuation: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {["Robert (Bob) Smith", "Mary-Jane Watson", "O'Neil", "Ana 🎉"].map((name) => (
        <Avatar key={name} name={name} />
      ))}
    </div>
  ),
};

export const NoNameNoEmail: Story = { args: { name: null } };

function AccountHeader({ viewingAs = false }: { viewingAs?: boolean }) {
  const label = viewingAs
    ? "Account: kaio@codelitt.com, viewing as Ana Souza"
    : "Account: kaio@codelitt.com";
  return (
    <div className="flex h-12 items-center justify-end border-b border-border bg-surface px-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full" aria-label={label}>
            <Avatar
              name="Kaio Magalhaes"
              email="kaio@codelitt.com"
              src={viewingAs ? null : PHOTO}
              size="xs"
              className={viewingAs ? "ring-2 ring-info" : undefined}
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Signed in as kaio@codelitt.com</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** The account-menu recipe: the Button owns the label, hover and focus ring. */
export const AccountMenu: Story = { render: () => <AccountHeader /> };

/**
 * The ring is color only: put "viewing as" in the button's label too (and in
 * a banner), not only in the ring.
 */
export const ViewingAs: Story = { render: () => <AccountHeader viewingAs /> };

export const DirectoryRow: Story = {
  render: () => (
    <ul className="flex max-w-sm flex-col divide-y divide-border-subtle rounded-lg border border-border bg-surface">
      {[
        { name: "Kaio Magalhaes", title: "Engineering", src: PHOTO },
        { name: "Ana Souza", title: "Property manager", src: BROKEN },
        { name: "Mary Ann Smith", title: "Leasing", src: null },
      ].map((person) => (
        <li key={person.name} className="flex items-center gap-3 p-3">
          <Avatar name={person.name} src={person.src} size="md" />
          <div>
            <h3 className="text-sm font-medium text-text-primary">{person.name}</h3>
            <p className="text-xs text-text-secondary">{person.title}</p>
          </div>
        </li>
      ))}
    </ul>
  ),
};

export const DirectoryCard: Story = {
  render: () => (
    <div className="flex max-w-sm items-center gap-4 rounded-lg border border-border bg-surface p-4">
      <Avatar name="Ana Souza" src={PHOTO_2} size="lg" className="shrink-0" />
      <div>
        <h2 className="text-base font-semibold text-text-primary">Ana Souza</h2>
        <p className="text-sm text-text-secondary">Property manager · Austin</p>
      </div>
    </div>
  ),
};

export const WhichMark: Story = {
  render: () => (
    <div className="flex items-start gap-8">
      <figure className="flex flex-col items-center gap-2">
        <Avatar name="Kaio Magalhaes" />
        <figcaption className="text-xs text-text-secondary">A person: Avatar</figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-2">
        <Monogram name="Slack" />
        <figcaption className="text-xs text-text-secondary">A tool or record: Monogram</figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-2">
        <ProductMark name="Commissions" />
        <figcaption className="text-xs text-text-secondary">A Carbon app: ProductMark</figcaption>
      </figure>
    </div>
  ),
};
