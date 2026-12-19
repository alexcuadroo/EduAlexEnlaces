import {
  Activity,
  Archive,
  ArrowUpRight,
  BatteryFull,
  BookOpen,
  ChevronDown,
  ClipboardList,
  Eraser,
  FileText,
  Folder,
  GitBranch,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Link,
  LogIn,
  Mail,
  Menu,
  Newspaper,
  Palette,
  Pencil,
  Pin,
  RefreshCw,
  ScanLine,
  Search,
  Server,
  Shuffle,
  Signal,
  Sparkles,
  Star,
  TrainFront,
  Trophy,
  Wifi,
  Wrench,
  X,
  type IconNode,
} from "lucide";

const ICONS: Record<string, IconNode> = {
  activity: Activity,
  archive: Archive,
  "arrow-up-right": ArrowUpRight,
  "battery-full": BatteryFull,
  "book-open": BookOpen,
  "chevron-down": ChevronDown,
  "clipboard-list": ClipboardList,
  eraser: Eraser,
  "file-text": FileText,
  folder: Folder,
  "git-branch": GitBranch,
  "graduation-cap": GraduationCap,
  "help-circle": HelpCircle,
  "layout-dashboard": LayoutDashboard,
  link: Link,
  "log-in": LogIn,
  mail: Mail,
  menu: Menu,
  newspaper: Newspaper,
  palette: Palette,
  pencil: Pencil,
  pin: Pin,
  "refresh-cw": RefreshCw,
  "scan-line": ScanLine,
  search: Search,
  server: Server,
  shuffle: Shuffle,
  signal: Signal,
  sparkles: Sparkles,
  star: Star,
  "train-front": TrainFront,
  trophy: Trophy,
  wifi: Wifi,
  wrench: Wrench,
  x: X,
};

type IconNodeWithChildren = readonly [
  tag: string,
  attrs: Record<string, string | number | undefined>,
];

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function renderNode([tag, attrs]: IconNodeWithChildren): string {
  const attributes = Object.entries(attrs)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => ` ${name}="${escapeAttr(String(value))}"`)
    .join("");
  return `<${tag}${attributes}></${tag}>`;
}

/**
 * Renders a Lucide icon as inline SVG. The markup is generated at build time,
 * so the page does not need to replace <i> elements at runtime.
 */
export function renderIcon(name: string): string {
  const iconNode = ICONS[name] ?? Folder;
  const children = (iconNode as unknown as IconNodeWithChildren[])
    .map(renderNode)
    .join("");

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"` +
    ` fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"` +
    ` stroke-linejoin="round" aria-hidden="true" data-lucide="${escapeAttr(name)}"` +
    ` class="lucide lucide-${escapeAttr(name)}">${children}</svg>`
  );
}
