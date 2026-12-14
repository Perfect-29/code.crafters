import {
  AppWindow,
  Bot,
  Boxes,
  Brush,
  Code2,
  Cpu,
  Gauge,
  Layers3,
  Workflow,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  "web-development": AppWindow,
  "app-development": Layers3,
  "ai-ml-solutions": Bot,
  "ui-ux-design": Brush,
  "3d-creative-design": Boxes,
  "automation-solutions": Workflow,
  "digital-marketing": Gauge,
  "software-development": Code2,
  "custom-digital-solutions": Cpu,
};

export default function ServiceIcon({ slug, size = 22 }: { slug: string; size?: number }) {
  const Icon = icons[slug] ?? Cpu;
  return <Icon size={size} strokeWidth={1.5} aria-hidden="true" />;
}
