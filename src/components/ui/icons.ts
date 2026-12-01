/**
 * The icons the design system draws with, re-exported so an app uses the same
 * set (and the same version) without depending on `lucide-react` itself or
 * hand-drawing SVGs.
 *
 * Named exports with an `Icon` suffix — `SearchIcon`, not `Search` — so none
 * shadows a browser global (`File`) or a component (`Search`).
 *
 * The list is short on purpose: an app gets these icons, not all of lucide.
 * They are re-exported from the package's one `"use client"` bundle, not from
 * a module each, so do not count on the ones you leave unimported being
 * dropped: a bundler that tree-shakes re-exports drops them, but a client
 * boundary (Next's app router) can ship the whole list.
 *
 * Every icon is an `<svg>` taking `size`, `className`, `strokeWidth` and the
 * SVG attributes. Lucide marks it `aria-hidden`, so an icon that is the only
 * content of a control needs a name on the control (`aria-label` on the
 * `Button`); one that means something on its own needs `aria-label` and
 * `role="img"` itself.
 *
 * Need one that is not here? Add it to this list rather than importing
 * `lucide-react` in the app.
 */
export {
  AlertCircle as AlertCircleIcon,
  ArrowDown as ArrowDownIcon,
  ArrowLeft as ArrowLeftIcon,
  ArrowRight as ArrowRightIcon,
  ArrowUp as ArrowUpIcon,
  ArrowUpDown as ArrowUpDownIcon,
  Ban as BanIcon,
  Calendar as CalendarIcon,
  Check as CheckIcon,
  CheckCircle2 as CheckCircleIcon,
  ChevronDown as ChevronDownIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  ChevronUp as ChevronUpIcon,
  ClipboardCheck as ClipboardCheckIcon,
  Copy as CopyIcon,
  Download as DownloadIcon,
  ExternalLink as ExternalLinkIcon,
  Eye as EyeIcon,
  File as FileIcon,
  FileText as FileTextIcon,
  Grip as AppsIcon,
  Info as InfoIcon,
  Layers as LayersIcon,
  LayoutDashboard as LayoutDashboardIcon,
  LoaderCircle as LoaderIcon,
  LogOut as LogOutIcon,
  MapPin as MapPinIcon,
  Menu as MenuIcon,
  MoreHorizontal as MoreHorizontalIcon,
  PanelLeft as PanelLeftIcon,
  PanelLeftClose as PanelLeftCloseIcon,
  Pencil as PencilIcon,
  Plus as PlusIcon,
  Search as SearchIcon,
  Settings as SettingsIcon,
  Trash2 as TrashIcon,
  TriangleAlert as WarningIcon,
  Upload as UploadIcon,
  UserRound as UserIcon,
  Users as UsersIcon,
  Wallet as WalletIcon,
  X as XIcon,
  type LucideIcon as IconComponent,
  type LucideProps as IconProps,
} from "lucide-react";
