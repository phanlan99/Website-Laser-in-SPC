"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { appFont } from "@/lib/fonts";

/* ------------------------------------------------------------------ */
/*  Nền không họa tiết, khớp với mép trái trang chủ (BackgroundLaser): */
/*  gradient tỏa từ tâm #111a2e → #0a1020 → #04060b + vignette tối     */
/*  → ở rìa trang màu gần như đen ánh xanh, giữa sáng hơn mép trên/dưới.*/
/*  Màu chủ đạo: xanh dương – đồng bộ chữ "NEW LASER MARKING" trang chủ.*/
/*  Đổi màu sidebar: sửa SIDEBAR_BASE / SIDEBAR_GRADIENT.              */
/* ------------------------------------------------------------------ */
/** Chữ thương hiệu: in hoa, giãn chữ, gradient xanh giống tiêu đề trang chủ */
const BRAND_TEXT =
  "whitespace-nowrap bg-gradient-to-r from-[#cfe0ff] via-[#7ea3ff] to-[#4f7dff] bg-clip-text font-bold uppercase tracking-[0.14em] text-transparent";

const SIDEBAR_BASE = "#070a14";
const SIDEBAR_GRADIENT =
  "radial-gradient(120% 55% at 100% 50%, rgba(28,40,69,.55) 0%, transparent 70%), " +
  "linear-gradient(180deg, #04060b 0%, #090e1b 50%, #04060b 100%)";
const HEADER_GRADIENT =
  "radial-gradient(60% 160% at 50% 100%, rgba(28,40,69,.5) 0%, transparent 70%), " +
  "linear-gradient(90deg, #04060b 0%, #090e1b 50%, #04060b 100%)";

const SURFACE: CSSProperties = {
  backgroundColor: SIDEBAR_BASE,
  backgroundImage: SIDEBAR_GRADIENT,
};
const HEADER_SURFACE: CSSProperties = {
  backgroundColor: SIDEBAR_BASE,
  backgroundImage: HEADER_GRADIENT,
};

/* ------------------------------------------------------------------ */
/*  Icon SVG                                                           */
/* ------------------------------------------------------------------ */
const iconProps = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const HomeIcon = () => (
  <svg {...iconProps}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V21h14V9.5" />
    <path d="M10 21v-6h4v6" />
  </svg>
);

const ChartIcon = () => (
  <svg {...iconProps}>
    <path d="M3 21h18" />
    <path d="M6 17V11" />
    <path d="M11 17V6" />
    <path d="M16 17v-4" />
    <path d="M20 17V8" />
  </svg>
);

const ErrorListIcon = () => (
  <svg {...iconProps}>
    <path d="M12 3 2.5 20h19L12 3Z" />
    <path d="M12 10v4" />
    <path d="M12 17.2v.1" />
  </svg>
);

const MenuIcon = () => (
  <svg {...iconProps} width={22} height={22}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

const CloseIcon = () => (
  <svg {...iconProps} width={20} height={20}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const ChevronLeftIcon = () => (
  <svg {...iconProps} width={16} height={16} strokeWidth={2}>
    <path d="M15 6l-6 6 6 6" />
  </svg>
);

const LogoMark = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
    <rect x="2" y="2" width="44" height="44" rx="6" stroke="currentColor" strokeWidth="1.5" />
    <rect x="6" y="6" width="36" height="36" rx="4" stroke="currentColor" strokeWidth="0.75" opacity=".6" />
    <circle cx="24" cy="24" r="9" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="24" cy="24" r="2.4" fill="#ffb066" />
    <path d="M24 10v6M24 32v6M10 24h6M32 24h6" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Danh mục                                                           */
/* ------------------------------------------------------------------ */
export type NavItem = {
  label: string;
  href: string;
  icon: ReactNode;
};

const NAV_ITEMS: NavItem[] = [
  { label: "Trang chủ", href: "/", icon: <HomeIcon /> },
  { label: "Thống kê", href: "/statistics", icon: <ChartIcon /> },
  { label: "Danh sách lỗi", href: "/errors", icon: <ErrorListIcon /> },
];

/* ------------------------------------------------------------------ */
/*  Lưu trạng thái thu gọn (giữ nguyên khi chuyển trang / tải lại)     */
/* ------------------------------------------------------------------ */
const STORAGE_KEY = "lm-sidebar-collapsed";
const CHANGE_EVENT = "lm-sidebar-collapsed-change";
let collapsedCache: boolean | null = null;

function getCollapsed(): boolean {
  if (collapsedCache === null) {
    try {
      collapsedCache = localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      collapsedCache = false;
    }
  }
  return collapsedCache;
}

function setCollapsed(value: boolean) {
  collapsedCache = value;
  try {
    localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  } catch {
    /* trình duyệt chặn storage: vẫn hoạt động trong phiên hiện tại */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribeCollapsed(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      collapsedCache = null;
      callback();
    }
  };
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

const noopSubscribe = () => () => {};
const getYear = () => new Date().getFullYear();

/* ------------------------------------------------------------------ */
/*  Các khối dùng chung                                                */
/* ------------------------------------------------------------------ */
function Logo({ compact, onNavigate }: { compact: boolean; onNavigate?: () => void }) {
  return (
    <div className={`border-b border-white/15 ${compact ? "mb-4 px-3 pb-5 pt-8" : "mb-4 px-6 pb-6 pt-9"}`}>
      <Link
        href="/"
        onClick={onNavigate}
        aria-label="Laser Marking – Trang chủ"
        className="flex flex-col items-center gap-3 rounded-lg text-center text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        <span className="text-[#7fa3ff] drop-shadow-[0_0_10px_rgba(79,125,255,.45)]">
          <LogoMark size={compact ? 38 : 48} />
        </span>
        {!compact && <span className={`${BRAND_TEXT} text-lg`}>Laser Marking</span>}
      </Link>
    </div>
  );
}

function NavList({
  items,
  pathname,
  compact,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  compact: boolean;
  onNavigate?: () => void;
}) {
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav className={`flex-1 ${compact ? "overflow-visible px-3" : "overflow-y-auto px-4"}`}>
      <ul className="space-y-1">
        {items.map((item) => {
          const active = isActive(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`group relative flex items-center rounded-lg py-2.5 text-base focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white ${
                  compact ? "justify-center px-0" : "gap-3 px-3.5"
                } ${
                  active
                    ? "bg-gradient-to-r from-[#2f5bea] to-[#4f7dff] font-semibold text-white shadow-[0_4px_14px_-4px_rgba(47,91,234,.6)]"
                    : "font-medium text-[#c9d3ea] hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className={`shrink-0 ${active ? "text-white" : "text-[#8fa6d8] group-hover:text-white"}`}>
                  {item.icon}
                </span>

                <span className={compact ? "sr-only" : "truncate"}>{item.label}</span>

                {compact && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-full top-1/2 z-30 ml-4 -translate-y-1/2 whitespace-nowrap rounded-md border border-white/10 bg-[#090e1b] px-2.5 py-1 text-sm font-medium text-white opacity-0 shadow-lg group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    {item.label}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/*  Sidebar                                                            */
/* ------------------------------------------------------------------ */
type SidebarProps = {
  /** Ghi đè danh mục nếu một page cần menu riêng */
  items?: NavItem[];
  /**
   * Đường dẫn dùng để tô sáng mục đang chọn.
   * - Bỏ trống: tự đọc URL bằng usePathname() (dùng cho trang có đường dẫn cố định)
   * - Truyền sẵn, vd "/statistics": bắt buộc cho trang có đường dẫn động như /statistics/[aufnr],
   *   vì khi bật cacheComponents Next.js không cho đọc URL lúc build ở các trang này.
   */
  activePath?: string;
};

export default function Sidebar({ items = NAV_ITEMS, activePath }: SidebarProps) {
  return activePath !== undefined ? (
    <SidebarView items={items} pathname={activePath} />
  ) : (
    <SidebarFromUrl items={items} />
  );
}

/** Đọc URL hiện tại rồi vẽ Sidebar */
function SidebarFromUrl({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return <SidebarView items={items} pathname={pathname} />;
}

function SidebarView({ items, pathname }: { items: NavItem[]; pathname: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribeCollapsed, getCollapsed, () => false);
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  // Năm chỉ lấy ở trình duyệt; lúc build trên server trả về null
  // (cacheComponents không cho gọi new Date() trong Client Component khi dựng sẵn trang)
  const year = useSyncExternalStore(noopSubscribe, getYear, () => null);
  const copyright = year ? `© ${year}` : "©";

  const closeMobile = () => setMobileOpen(false);

  // Menu mobile đang mở: khóa cuộn, Esc để đóng, tự đóng khi lên desktop
  useEffect(() => {
    if (!mobileOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (mq.matches) setMobileOpen(false);
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onChange);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onChange);
    };
  }, [mobileOpen]);

  return (
    <>
      {/* ================= DESKTOP: sidebar thu gọn / mở rộng ================= */}
      <aside
        aria-label="Điều hướng chính"
        style={SURFACE}
        className={`${appFont.className} relative hidden shrink-0 flex-col text-white transition-[width] duration-300 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:z-20 lg:flex lg:h-screen ${
          collapsed ? "lg:w-20" : "lg:w-64"
        }`}
      >
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Mở rộng" : "Thu gọn"}
          className="absolute -right-4 top-24 z-30 flex h-8 w-8 items-center justify-center rounded-full border border-[#4f7dff] bg-[#090e1b] text-[#7fa3ff] shadow-md hover:bg-[#1c2845] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7fa3ff]"
        >
          <span className={`transition-transform duration-300 motion-reduce:transition-none ${collapsed ? "rotate-180" : ""}`}>
            <ChevronLeftIcon />
          </span>
        </button>

        <Logo compact={collapsed} />
        <NavList items={items} pathname={pathname} compact={collapsed} />

        <div className="whitespace-nowrap border-t border-white/15 py-5 text-center text-sm text-white/80">
          {collapsed ? copyright : `${copyright} Laser Marking`}
        </div>
      </aside>

      {/* ================= MOBILE: thanh trên cùng ================= */}
      <header
        style={HEADER_SURFACE}
        className={`${appFont.className} sticky top-0 z-30 flex items-center justify-between border-b border-white/15 px-4 py-3 text-white lg:hidden`}
      >
        <Link href="/" className="flex items-center gap-2.5 text-[#7fa3ff]">
          <LogoMark size={30} />
          <span className={`${BRAND_TEXT} text-base`}>Laser Marking</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Mở menu"
          aria-expanded={mobileOpen}
          aria-controls="mobile-sidebar"
          className="rounded-lg border border-white/40 p-1.5 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <MenuIcon />
        </button>
      </header>

      {/* ================= MOBILE: ngăn kéo menu (portal vào <body>) ================= */}
      {mounted &&
        createPortal(
          <div className={`${appFont.className} lg:hidden`}>
            <div
              onClick={closeMobile}
              aria-hidden
              className={`fixed inset-0 z-[90] bg-[#04060b]/60 transition-opacity duration-300 motion-reduce:transition-none ${
                mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            />

            <aside
              id="mobile-sidebar"
              role="dialog"
              aria-modal="true"
              aria-label="Menu điều hướng"
              inert={!mobileOpen}
              style={{ ...SURFACE, transform: mobileOpen ? "translateX(0)" : "translateX(-100%)" }}
              className="fixed inset-y-0 left-0 z-[100] flex h-dvh w-72 max-w-[85vw] flex-col text-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none"
            >
              <button
                type="button"
                onClick={closeMobile}
                aria-label="Đóng menu"
                className="absolute right-3 top-3 rounded-md p-1 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
              >
                <CloseIcon />
              </button>

              <Logo compact={false} onNavigate={closeMobile} />
              <NavList items={items} pathname={pathname} compact={false} onNavigate={closeMobile} />

              <div className="border-t border-white/15 px-6 py-5 text-center text-sm text-white/80">
                {copyright} Laser Marking
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </>
  );
}