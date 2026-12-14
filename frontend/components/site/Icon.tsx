import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Camera,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Clock,
  CreditCard,
  Eye,
  Heart,
  Home,
  Inbox,
  Info,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Minus,
  Package,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Ruler,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Trash,
  Triangle,
  Truck,
  Upload,
  User,
  Users,
  Wrench,
  X,
  ZoomIn,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  search: Search,
  heart: Heart,
  user: User,
  users: Users,
  menu: Menu,
  close: X,
  "arrow-right": ArrowRight,
  "arrow-left": ArrowLeft,
  "arrow-up-right": ArrowUpRight,
  check: Check,
  "check-circle": CircleCheck,
  ruler: Ruler,
  upload: Upload,
  calendar: CalendarDays,
  clock: Clock,
  "map-pin": MapPin,
  phone: Phone,
  mail: Mail,
  shield: ShieldCheck,
  truck: Truck,
  truck2: Truck,
  sparkles: Sparkles,
  sliders: SlidersHorizontal,
  layers: Layers,
  sun: Sun,
  "chevron-down": ChevronDown,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  edit: Pencil,
  trash: Trash,
  plus: Plus,
  minus: Minus,
  eye: Eye,
  logout: LogOut,
  logout2: LogOut,
  dashboard: LayoutDashboard,
  grid: LayoutGrid,
  inbox: Inbox,
  wrench: Wrench,
  package: Package,
  send: Send,
  star: Star,
  info: Info,
  camera: Camera,
  home: Home,
  clipboard: ClipboardList,
  message: MessageSquare,
  refresh: RefreshCw,
  alert: Triangle,
  filter: SlidersHorizontal,
  card: CreditCard,
  chart: ChartColumn,
  zoom: ZoomIn,
};

type IconProps = {
  name: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
  filled?: boolean;
};

export default function Icon({
  name,
  size = 20,
  strokeWidth = 1.8,
  className,
  filled,
}: IconProps) {
  const Component = ICONS[name] ?? Info;

  return (
    <span className={`icon ${className ?? ""}`}>
      <Component
        size={size}
        strokeWidth={strokeWidth}
        fill={filled ? "currentColor" : "none"}
        aria-hidden
      />
    </span>
  );
}
