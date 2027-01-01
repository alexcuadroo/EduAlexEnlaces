import {
  Activity,
  Apple,
  ArrowUpRight,
  Backpack,
  BookOpen,
  Calculator,
  Cookie,
  Folder,
  HelpCircle,
  Lightbulb,
  Link,
  LoaderPinwheel,
  LogIn,
  Mail,
  Newspaper,
  Pencil,
  QrCode,
  Rocket,
  Ruler,
  Star,
  Wrench,
  X,
  type IconNode,
} from "lucide";

const ICONS: Record<string, IconNode> = {
  activity: Activity,
  apple: Apple,
  "arrow-up-right": ArrowUpRight,
  backpack: Backpack,
  "book-open": BookOpen,
  calculator: Calculator,
  cookie: Cookie,
  folder: Folder,
  "help-circle": HelpCircle,
  lightbulb: Lightbulb,
  link: Link,
  "loader-pinwheel": LoaderPinwheel,
  "log-in": LogIn,
  mail: Mail,
  newspaper: Newspaper,
  pencil: Pencil,
  "qr-code": QrCode,
  rocket: Rocket,
  ruler: Ruler,
  star: Star,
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
