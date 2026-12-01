import { act, fireEvent, isInaccessible, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as barrel from "@/index";
import { Avatar } from "../avatar";
import { deriveAvatarInitials } from "../avatar-initials";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu";
import { Monogram } from "../monogram";

const PHOTO = "https://example.com/kaio.png";

function tile(ui: React.ReactElement) {
  return render(ui).container.firstElementChild as HTMLElement;
}

/**
 * Makes every image look already finished, as a cached or pre-hydration one
 * is. `requested: false` is a lazy one the browser hasn't started yet.
 */
function stubFinishedImage(naturalWidth: number, { requested = true, decodes }: { requested?: boolean; decodes?: boolean } = {}) {
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(naturalWidth);
  vi.spyOn(HTMLImageElement.prototype, "currentSrc", "get").mockImplementation(function (this: HTMLImageElement) {
    return requested ? this.src : "";
  });
  if (decodes !== undefined) {
    // jsdom has no decode(); restored after each test.
    HTMLImageElement.prototype.decode = vi.fn(() =>
      decodes ? Promise.resolve() : Promise.reject(new Error("broken")),
    ) as HTMLImageElement["decode"];
  }
}

const realDecode = HTMLImageElement.prototype.decode;

afterEach(() => {
  vi.restoreAllMocks();
  HTMLImageElement.prototype.decode = realDecode;
});

describe("Avatar", () => {
  it("is exported from the package root with its initials helper", () => {
    expect(barrel.Avatar).toBe(Avatar);
    expect(barrel.deriveAvatarInitials).toBe(deriveAvatarInitials);
    expect(barrel.UserIcon).toBeDefined();
  });

  it("is a circle at each size, md by default", () => {
    expect(tile(<Avatar name="Kaio Magalhaes" size="xs" />)).toHaveClass("rounded-full", "size-7", "text-xs");
    expect(tile(<Avatar name="Kaio Magalhaes" size="sm" />)).toHaveClass("rounded-full", "size-8", "text-xs");
    expect(tile(<Avatar name="Kaio Magalhaes" />)).toHaveClass("rounded-full", "size-10", "text-sm");
    expect(tile(<Avatar name="Kaio Magalhaes" size="lg" />)).toHaveClass("rounded-full", "size-12", "text-base");
  });

  it.each([
    ["sm", "size-8"],
    ["md", "size-10"],
    ["lg", "size-12"],
  ] as const)("matches Monogram's box at %s", (size, box) => {
    expect(tile(<Avatar name="Kaio Magalhaes" size={size} />)).toHaveClass(box);
    expect(tile(<Monogram name="Kaio Magalhaes" size={size} />)).toHaveClass(box);
  });

  it("merges className, keeping the circle", () => {
    const el = tile(<Avatar name="Kaio Magalhaes" className="ring-2 ring-info shrink-0" />);
    expect(el).toHaveClass("ring-2", "ring-info", "shrink-0", "rounded-full");
  });

  it("shows the initials from the name", () => {
    expect(tile(<Avatar name="Mary Ann Smith" />)).toHaveTextContent("MS");
    expect(tile(<Avatar name={null} email="kaio.magalhaes@codelitt.com" />)).toHaveTextContent("KM");
  });

  it.each([
    ["no name and no email", <Avatar key="none" />],
    ["a name with no letters", <Avatar key="emoji" name="🎉" />],
  ])("shows a person icon for %s, never a question mark", (_, ui) => {
    const el = tile(ui);
    expect(el.querySelector("svg")).not.toBeNull();
    expect(el).not.toHaveTextContent("?");
  });

  it.each([null, undefined, ""])("renders no image for src %j", (src) => {
    const el = tile(<Avatar name="Kaio Magalhaes" src={src} />);
    expect(el.querySelector("img")).toBeNull();
    expect(el).toHaveTextContent("KM");
  });

  it("keeps the initials under a transparent photo until it loads, then shows only the photo", () => {
    const el = tile(<Avatar name="Kaio Magalhaes" src={PHOTO} />);
    const img = el.querySelector("img")!;
    expect(img).toHaveClass("opacity-0");
    expect(el).toHaveTextContent("KM");

    fireEvent.load(img);
    expect(img).toHaveClass("opacity-100", "object-cover");
    expect(el).not.toHaveTextContent("KM");
  });

  it("drops the photo and shows the initials when it fails", () => {
    const el = tile(<Avatar name="Kaio Magalhaes" src={PHOTO} />);
    fireEvent.error(el.querySelector("img")!);
    expect(el.querySelector("img")).toBeNull();
    expect(el).toHaveTextContent("KM");
  });

  it("tries a new src after an earlier one failed, and the old one again after that", () => {
    const { container, rerender } = render(<Avatar name="Kaio Magalhaes" src="https://example.com/a.png" />);
    const el = container.firstElementChild as HTMLElement;
    fireEvent.error(el.querySelector("img")!);

    rerender(<Avatar name="Kaio Magalhaes" src="https://example.com/b.png" />);
    const next = el.querySelector("img");
    expect(next).toHaveAttribute("src", "https://example.com/b.png");
    expect(next).toHaveClass("opacity-0");
    expect(el).toHaveTextContent("KM");

    // Only the last result is kept, so once b.png has one, a.png gets another try.
    fireEvent.load(next!);
    rerender(<Avatar name="Kaio Magalhaes" src="https://example.com/a.png" />);
    expect(el.querySelector("img")).toHaveAttribute("src", "https://example.com/a.png");
  });

  it("sends a referrer policy the app sets", () => {
    const el = tile(<Avatar name="Kaio Magalhaes" src={PHOTO} referrerPolicy="origin" />);
    expect(el.querySelector("img")).toHaveAttribute("referrerpolicy", "origin");
  });

  it("tries a failed photo again when the app switches back before the other one settles", () => {
    const { container, rerender } = render(<Avatar name="Kaio Magalhaes" src="https://example.com/a.png" />);
    fireEvent.error(container.querySelector("img")!);
    rerender(<Avatar name="Ana Souza" src="https://example.com/b.png" />);
    rerender(<Avatar name="Kaio Magalhaes" src="https://example.com/a.png" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.com/a.png");
  });

  it("loads the photo lazily, without a referrer or alt text", () => {
    const img = tile(<Avatar name="Kaio Magalhaes" src={PHOTO} />).querySelector("img");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("decoding", "async");
  });

  it("shows the same initials whatever the photo did", () => {
    const expected = deriveAvatarInitials("Kaio Magalhaes", "zzz@x.com");
    const el = tile(<Avatar name="Kaio Magalhaes" email="zzz@x.com" src={PHOTO} />);
    expect(el).toHaveTextContent(expected);
    fireEvent.error(el.querySelector("img")!);
    expect(el).toHaveTextContent(expected);
  });

  it("marks an image that finished before React saw it", () => {
    stubFinishedImage(64);
    const loaded = tile(<Avatar name="Kaio Magalhaes" src={PHOTO} />);
    expect(loaded.querySelector("img")).toHaveClass("opacity-100");
    expect(loaded).not.toHaveTextContent("KM");

  });

  it("never drops a finished photo on a failed decode; the initials show until an error event", async () => {
    stubFinishedImage(0, { decodes: false });
    const unsure = tile(<Avatar name="Kaio Magalhaes" src="https://example.com/missing.png" />);
    await act(async () => {});
    expect(unsure).toHaveTextContent("KM");
    const img = unsure.querySelector("img");
    expect(img).toHaveClass("opacity-0");
    fireEvent.error(img!);
    expect(unsure.querySelector("img")).toBeNull();
    expect(unsure).toHaveTextContent("KM");
  });

  it("starts a photo over when it comes back after no photo (viewing as)", () => {
    const { container, rerender } = render(<Avatar name="Kaio Magalhaes" src={PHOTO} />);
    fireEvent.load(container.querySelector("img")!);
    rerender(<Avatar name="Kaio Magalhaes" src={null} />);
    expect(container).toHaveTextContent("KM");
    rerender(<Avatar name="Kaio Magalhaes" src={PHOTO} />);
    expect(container).toHaveTextContent("KM");
    expect(container.querySelector("img")).toHaveClass("opacity-0");
  });

  it("shows a cached SVG with only a viewBox, which reports no width but decodes", async () => {
    stubFinishedImage(0, { decodes: true });
    const svg = tile(<Avatar name="Kaio Magalhaes" src="https://example.com/kaio.svg" />);
    await act(async () => {});
    expect(svg.querySelector("img")).toHaveClass("opacity-100");
    expect(svg).not.toHaveTextContent("KM");
  });

  it("leaves a lazy photo the browser hasn't requested yet to load later", async () => {
    stubFinishedImage(0, { requested: false, decodes: false });
    const lazy = tile(<Avatar name="Kaio Magalhaes" src={PHOTO} />);
    await act(async () => {});
    const img = lazy.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveClass("opacity-0");
    vi.restoreAllMocks();
    fireEvent.load(img!);
    expect(lazy.querySelector("img")).toHaveClass("opacity-100");
  });

  it("drops the amber fill behind a loaded photo", () => {
    const loaded = tile(<Avatar name="Kaio Magalhaes" src={PHOTO} />);
    expect(loaded).toHaveClass("bg-accent-muted");
    fireEvent.load(loaded.querySelector("img")!);
    expect(loaded).toHaveClass("bg-transparent");
  });

  it("shows the initials, not the old photo, while a new src loads", () => {
    const { container, rerender } = render(<Avatar name="Kaio Magalhaes" src="https://example.com/a.png" />);
    fireEvent.load(container.querySelector("img")!);
    rerender(<Avatar name="Ana Souza" src="https://example.com/b.png" />);
    expect(container.querySelector('img[src="https://example.com/a.png"]')).toBeNull();
    expect(container).toHaveTextContent("AS");
  });


  it("hydrates server markup without a mismatch and marks a photo that already loaded", () => {
    const ui = <Avatar name="Kaio Magalhaes" src={PHOTO} />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(ui);
    document.body.append(container);
    const consoleError = vi.spyOn(console, "error");
    stubFinishedImage(64);

    let root: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      root = hydrateRoot(container, ui);
    });

    expect(container.querySelector("img")).toHaveClass("opacity-100");
    expect(container).not.toHaveTextContent("KM");
    expect(consoleError).not.toHaveBeenCalled();
    act(() => root?.unmount());
    container.remove();
  });

  it("is hidden from screen readers and holds nothing focusable", () => {
    const focusable = "a,button,input,select,textarea,[tabindex]";
    const el = tile(<Avatar name="Kaio Magalhaes" src={PHOTO} />);
    expect(el).toHaveAttribute("aria-hidden", "true");
    expect(el.querySelectorAll(focusable)).toHaveLength(0);
    fireEvent.load(el.querySelector("img")!);
    expect(el.querySelectorAll(focusable)).toHaveLength(0);
    expect(tile(<Avatar />).querySelectorAll(focusable)).toHaveLength(0);
  });

  it("is drawn with the muted accent tokens only", () => {
    const el = tile(<Avatar name="Kaio Magalhaes" />);
    expect(el).toHaveClass("bg-accent-muted", "text-accent-text");
    expect(el.className).not.toMatch(/#|\b(amber|zinc|neutral|gray|slate|stone|orange|yellow|white|black)(-\d|\b)/);
  });

  it("leaves a name heading beside it as the only name read", () => {
    const { container } = render(
      <div>
        <Avatar name="Kaio Magalhaes" size="lg" />
        <h2>Kaio Magalhaes</h2>
      </div>,
    );
    expect(isInaccessible(container.querySelector("[aria-hidden]")!)).toBe(true);
    expect(screen.getAllByRole("heading", { name: "Kaio Magalhaes" })).toHaveLength(1);
  });
});

describe("Avatar as an account-menu trigger", () => {
  function AccountMenu({ label }: { label?: string }) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full" aria-label={label}>
            <Avatar name="Kaio Magalhaes" email="kaio@codelitt.com" size="xs" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  it("is named by the button's label only", () => {
    render(<AccountMenu label="Account: kaio@codelitt.com" />);
    expect(screen.getByRole("button")).toHaveAccessibleName("Account: kaio@codelitt.com");
  });

  it("adds nothing to the name of an unlabelled button", () => {
    render(<AccountMenu />);
    expect(screen.getByRole("button")).toHaveAccessibleName("");
  });

  it("opens the menu with Enter and with Space", async () => {
    const user = userEvent.setup();
    render(<AccountMenu label="Account: kaio@codelitt.com" />);
    const button = screen.getByRole("button");

    button.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    button.focus();
    await user.keyboard(" ");
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("leaves the focus ring to the button", () => {
    render(<AccountMenu label="Account: kaio@codelitt.com" />);
    const button = screen.getByRole("button");
    expect(button.className).toMatch(/focus-visible:/);
    expect(button.querySelector("[aria-hidden]")!.className).not.toMatch(/focus/);
  });
});
