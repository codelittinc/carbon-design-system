import type { Meta, StoryObj } from "@storybook/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";
import { cn } from "@/lib/cn";
import { AppSidebar } from "./app-sidebar";
import { AppSidebarGroup, AppSidebarItem, AppSidebarTrigger, type AppSidebarIcon } from "./app-sidebar-parts";
import {
  CalendarIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  LayersIcon,
  LayoutDashboardIcon,
  MapPinIcon,
  SettingsIcon,
  UsersIcon,
  WalletIcon,
} from "./icons";
import { Label } from "./label";
import { SegmentedControl } from "./segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

i18n.addResourceBundle(
  "en",
  "appSidebar",
  {
    track: "Track", manage: "Manage", reports: "Reports", overview: "Overview", people: "People",
    onboarding: "Onboarding", tickets: "Tickets", products: "Products", jobTitles: "Job titles",
    departments: "Departments", dashboard: "Dashboard", myCommission: "My commission",
    payroll: "Payroll", properties: "Properties", calendar: "Calendar", settings: "Settings",
    longLabel: "Reconciliation exceptions waiting for review",
    mode: "Mode", operations: "Operations", accounting: "Accounting", period: "Accounting period",
    june: "June 2026", may: "May 2026", april: "April 2026",
    pageTitle: "Overview", pageBody: "Page content. The app offsets it by the sidebar's width.",
    banner: "Viewing as Jordan Avery",
  },
  true,
  true,
);
i18n.addResourceBundle(
  "es",
  "appSidebar",
  {
    track: "Seguimiento", manage: "Administrar", reports: "Informes", overview: "Resumen",
    people: "Personas", onboarding: "Incorporación", tickets: "Tickets", products: "Productos",
    jobTitles: "Cargos", departments: "Departamentos", dashboard: "Panel",
    myCommission: "Mi comisión", payroll: "Nómina", properties: "Propiedades",
    calendar: "Calendario", settings: "Configuración",
    longLabel: "Excepciones de conciliación pendientes de revisión",
    mode: "Modo", operations: "Operaciones", accounting: "Contabilidad", period: "Periodo contable",
    june: "Junio de 2026", may: "Mayo de 2026", april: "Abril de 2026",
    pageTitle: "Resumen", pageBody: "Contenido de la página. La app lo desplaza el ancho de la barra lateral.",
    banner: "Viendo como Jordan Avery",
  },
  true,
  true,
);

type Group = { heading: string | null; items: [key: string, icon: AppSidebarIcon][] };

const GATEKEEPER: Group[] = [
  {
    heading: "track",
    items: [["overview", LayoutDashboardIcon], ["people", UsersIcon], ["onboarding", ClipboardCheckIcon], ["tickets", FileTextIcon]],
  },
  { heading: "manage", items: [["products", LayersIcon], ["jobTitles", WalletIcon], ["departments", MapPinIcon]] },
];

const MIXED: Group[] = [
  { heading: null, items: [["dashboard", LayoutDashboardIcon], ["myCommission", WalletIcon]] },
  { heading: "manage", items: [["payroll", FileTextIcon], ["properties", MapPinIcon]] },
  { heading: "reports", items: [] },
];

const LONG: Group[] = [
  { heading: "track", items: [["longLabel", ClipboardCheckIcon], ...GATEKEEPER[0].items, ["calendar", CalendarIcon], ["payroll", FileTextIcon]] },
  { heading: "manage", items: [...GATEKEEPER[1].items, ["properties", MapPinIcon], ["settings", SettingsIcon], ["myCommission", WalletIcon]] },
  { heading: "reports", items: [...GATEKEEPER[0].items, ["dashboard", LayoutDashboardIcon], ["calendar", CalendarIcon]] },
];

/** A Backbone-style period picker, for the phone-only slot. Its value lives in Demo: the slot mounts afresh when the Sheet opens. */
function PeriodSelect({ period, setPeriod }: { period: string; setPeriod: (period: string) => void }) {
  const { t } = useTranslation("appSidebar");
  const id = useId();
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{t("period")}</Label>
      <Select value={period} onValueChange={setPeriod}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="2026-06">{t("june")}</SelectItem>
          <SelectItem value="2026-05">{t("may")}</SelectItem>
          <SelectItem value="2026-04">{t("april")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

/** Its value lives in Demo, as an app's would: slot content mounts afresh when the Sheet opens. */
function ModeSwitch({ mode, setMode }: { mode: string | null; setMode: (mode: string | null) => void }) {
  const { t } = useTranslation("appSidebar");
  return (
    <SegmentedControl
      aria-label={t("mode")}
      size="sm"
      className="w-full"
      options={[
        { value: "operations", label: t("operations") },
        { value: "accounting", label: t("accounting") },
      ]}
      value={mode}
      onChange={setMode}
    />
  );
}

interface DemoProps {
  productName?: string;
  groups?: Group[];
  collapsed?: boolean;
  mobileOpen?: boolean;
  loading?: boolean;
  modeSwitch?: boolean;
  period?: boolean;
  banner?: boolean;
}

/**
 * The aside is `position: fixed`; the frame's transform makes it the
 * containing block, so the sidebar stays inside the story. `h-full` (and the
 * banner's `top-16`) go through `className`, as an app's offset would.
 */
function Demo({ productName = "Gatekeeper", groups = GATEKEEPER, banner = false, ...initial }: DemoProps) {
  const { t } = useTranslation("appSidebar");
  const [collapsed, setCollapsed] = useState(initial.collapsed ?? false);
  const [mobileOpen, setMobileOpen] = useState(initial.mobileOpen ?? false);
  const [active, setActive] = useState("0-0");
  const [mode, setMode] = useState<string | null>("operations");
  const [period, setPeriod] = useState("2026-06");
  return (
    <div className="relative h-[640px] overflow-hidden rounded-md border border-border [transform:translateZ(0)]">
      {banner && (
        <div className="flex h-16 items-center bg-accent-muted px-4 text-sm text-accent-text">{t("banner")}</div>
      )}
      <AppSidebar
        productName={productName}
        brandLink={<a href="#home" />}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
        loading={initial.loading}
        belowBrand={initial.modeSwitch ? <ModeSwitch mode={mode} setMode={setMode} /> : undefined}
        sheetOnly={initial.period ? <PeriodSelect period={period} setPeriod={setPeriod} /> : undefined}
        className={banner ? "top-16 h-[calc(100%-4rem)]" : "h-full"}
      >
        {groups.map((group, g) => (
          <AppSidebarGroup key={g} heading={group.heading && t(group.heading)}>
            {group.items.map(([key, icon], i) => (
              // A plain <a> stands in for the app's router link.
              <AppSidebarItem key={i} asChild label={t(key)} icon={icon} active={active === `${g}-${i}`}>
                <a
                  href={`#${key}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActive(`${g}-${i}`);
                  }}
                />
              </AppSidebarItem>
            ))}
          </AppSidebarGroup>
        ))}
      </AppSidebar>
      <div
        className={cn(
          "transition-[padding] duration-200 motion-reduce:transition-none",
          collapsed ? "md:pl-[var(--sidebar-collapsed-width)]" : "md:pl-[var(--sidebar-width)]",
        )}
      >
        <div className="flex h-[var(--header-height)] items-center gap-2 border-b border-border-subtle px-4">
          <AppSidebarTrigger onMobileOpenChange={setMobileOpen} mobileOpen={mobileOpen} />
          <span className="text-sm font-medium text-text-primary">{t("pageTitle")}</span>
        </div>
        <p className="p-6 text-sm text-text-secondary">{t("pageBody")}</p>
      </div>
    </div>
  );
}

/**
 * The Carbon app sidebar. The app passes its own links (`asChild`), which item
 * is active, and both open states; the sidebar stores nothing and reads no URL.
 * The toggle at the bottom collapses it to an icon rail. Below `md` it is a
 * Sheet opened with `AppSidebarTrigger`.
 */
const meta: Meta = {
  title: "Components/Navigation/AppSidebar",
  component: AppSidebar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj;

export const Expanded: Story = { render: () => <Demo /> };

/** The icon rail. Hover or Tab to an item for its name. */
export const Collapsed: Story = { render: () => <Demo collapsed /> };

/** An unheaded group, a headed one, and a group with no items, which draws nothing. Collapse to see the divider. */
export const HeadedAndUnheadedGroups: Story = {
  render: () => <Demo productName="Commissions" groups={MIXED} />,
};

export const Loading: Story = { render: () => <Demo loading /> };

export const LoadingCollapsed: Story = { render: () => <Demo loading collapsed /> };

/** A control under the brand, such as Backbone's mode switch. The rail hides it. */
export const UnderBrandSlot: Story = {
  render: () => <Demo productName="Backbone" modeSwitch />,
};

/** Below `md`: the Sheet, open at load, with the mode switch and the phone-only period picker. */
export const PhoneSheet: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  render: () => <Demo productName="Backbone" modeSwitch period mobileOpen />,
};

/** No groups: the brand, an empty nav and the toggle. */
export const Empty: Story = { render: () => <Demo groups={[]} /> };

/** Many items scroll; long labels truncate; a long product name is clipped. */
export const LongContent: Story = {
  render: () => <Demo productName="Delinquency Center and Collections" groups={LONG} />,
};

/** Gatekeeper's view-as banner: the app moves the aside down with `className`. */
export const BannerOffset: Story = { render: () => <Demo banner /> };

/** Storybook opens in dark; this pins the light theme. */
export const LightTheme: Story = {
  ...Expanded,
  parameters: { themes: { themeOverride: "light" } },
};
