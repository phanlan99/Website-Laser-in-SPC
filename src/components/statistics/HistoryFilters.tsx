"use client";

import { usePathname, useRouter } from "next/navigation";
import { useId, useState, useTransition, type ReactNode } from "react";
import type { MachineOption } from "@/lib/machines";

/** Giá trị bộ lọc trên form (khớp với HistoryFilters ở server) */
export type FilterValues = {
  from: string;
  to: string;
  aufnr: string;
  mahang: string;
  productType: string;
  productMahang: string;
  /** "" | "yes" | "no" */
  errorFilter: string;
  /** Số máy (mamay), "" = tất cả */
  machine: string;
};

type Props = {
  initial: FilterValues;
  productTypes: string[];
  productMahangs: string[];
  machines: MachineOption[];
};

function toYMD(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toYMD(d);
}

const PRESETS: { label: string; range: () => [string, string] }[] = [
  { label: "Hôm nay", range: () => [daysAgo(0), daysAgo(0)] },
  { label: "7 ngày", range: () => [daysAgo(6), daysAgo(0)] },
  { label: "30 ngày", range: () => [daysAgo(29), daysAgo(0)] },
  {
    label: "Tháng này",
    range: () => {
      const now = new Date();
      return [toYMD(new Date(now.getFullYear(), now.getMonth(), 1)), toYMD(now)];
    },
  },
];

/** Tạo URL ?from=&to=&aufnr=&mahang=&ptype=&pcode= (bỏ các ô trống) */
function buildQuery(v: FilterValues): string {
  const p = new URLSearchParams({ from: v.from, to: v.to });
  if (v.aufnr.trim()) p.set("aufnr", v.aufnr.trim());
  if (v.mahang.trim()) p.set("mahang", v.mahang.trim());
  if (v.productType) p.set("ptype", v.productType);
  if (v.productMahang.trim()) p.set("pcode", v.productMahang.trim());
  if (v.machine) p.set("may", v.machine);
  if (v.errorFilter) p.set("err", v.errorFilter);
  return p.toString();
}

/** Các bộ lọc phụ nằm trong ngăn "Bộ lọc khác" */
const SECONDARY: (keyof FilterValues)[] = ["mahang", "productType", "productMahang", "machine", "errorFilter"];
const EMPTY_FIELDS = { aufnr: "", mahang: "", productType: "", productMahang: "", errorFilter: "", machine: "" };

const fieldCls =
  "h-9 w-full rounded-lg border border-[#d9e0ec] bg-white px-3 text-sm text-[#0f1a2e] outline-none placeholder:text-[#a3acc2] hover:border-[#c3cbdc] focus:border-[#2f5bea] focus:ring-4 focus:ring-[#2f5bea]/10";
const labelCls = "mb-1 block text-[11px] font-semibold text-[#8a94ad]";

/* ------------------------------------------------------------------ */
/*  Icon nhỏ                                                           */
/* ------------------------------------------------------------------ */
const Svg = ({ children, size = 16 }: { children: ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);
const SearchIcon = () => (
  <Svg>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
);
const CalendarIcon = () => (
  <Svg>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Svg>
);
const SlidersIcon = () => (
  <Svg>
    <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
    <circle cx="16" cy="6" r="2" />
    <circle cx="10" cy="12" r="2" />
    <circle cx="18" cy="18" r="2" />
  </Svg>
);
const ChevronIcon = ({ open }: { open: boolean }) => (
  <span className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
    <Svg size={14}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  </span>
);

/**
 * Bộ lọc trang thống kê – gọn 1 dòng:
 *   [Chọn nhanh] [Từ ngày → Đến ngày] [AUFNR] [Bộ lọc khác] [Xóa] [Tìm kiếm]
 * Ngăn "Bộ lọc khác" (Mã hàng, Loại hàng, Mã viết tắt, Mã máy, Khắc lỗi) tự mở khi đang có lọc phụ.
 * Bấm Tìm kiếm → đẩy lên URL → Server Component truy vấn lại database.
 */
export default function HistoryFilters({ initial, productTypes, productMahangs, machines }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const listId = useId();
  const panelId = useId();
  const [v, setV] = useState<FilterValues>(initial);
  const [pending, startTransition] = useTransition();

  const secondaryCount = SECONDARY.filter((k) => initial[k]).length;
  const [open, setOpen] = useState(secondaryCount > 0);

  const set = (k: keyof FilterValues) => (e: { target: { value: string } }) =>
    setV((prev) => ({ ...prev, [k]: e.target.value }));

  const apply = (next: FilterValues) => {
    if (!next.from || !next.to) return;
    const fixed = next.from <= next.to ? next : { ...next, from: next.to, to: next.from };
    setV(fixed);
    startTransition(() => router.push(`${pathname}?${buildQuery(fixed)}`));
  };

  const hasFieldFilter = Boolean(initial.aufnr) || secondaryCount > 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(v);
      }}
      className="rounded-2xl border border-[#e3e8f2] bg-white p-3 shadow-sm"
      aria-label="Bộ lọc thống kê"
    >
      {/* ================= Dòng chính ================= */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Chọn nhanh */}
        <div className="flex w-full rounded-lg bg-[#eef2f9] p-0.5 sm:w-auto" role="group" aria-label="Chọn nhanh khoảng thời gian">
          {PRESETS.map((p) => {
            const [f, t] = p.range();
            const active = f === initial.from && t === initial.to;
            return (
              <button
                key={p.label}
                type="button"
                disabled={pending}
                aria-pressed={active}
                onClick={() => apply({ ...v, from: f, to: t })}
                className={`h-8 flex-1 whitespace-nowrap rounded-md px-3 text-xs font-semibold sm:flex-none ${
                  active ? "bg-white text-[#1d3f8f] shadow-sm" : "text-[#5b6785] hover:text-[#0f1a2e]"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Khoảng ngày: 1 khối duy nhất */}
        <div className="flex h-9 w-full items-center gap-1.5 rounded-lg border border-[#d9e0ec] bg-white pl-3 pr-1 text-sm text-[#0f1a2e] focus-within:border-[#2f5bea] focus-within:ring-4 focus-within:ring-[#2f5bea]/10 hover:border-[#c3cbdc] sm:w-auto">
          <span className="shrink-0 text-[#8a94ad]">
            <CalendarIcon />
          </span>
          <input
            type="date"
            aria-label="Từ ngày"
            value={v.from}
            max={v.to}
            onChange={set("from")}
            required
            className="h-full min-w-0 flex-1 bg-transparent outline-none sm:w-[8.5rem] sm:flex-none"
          />
          <span className="shrink-0 text-[#a3acc2]" aria-hidden>
            →
          </span>
          <input
            type="date"
            aria-label="Đến ngày"
            value={v.to}
            min={v.from}
            onChange={set("to")}
            required
            className="h-full min-w-0 flex-1 bg-transparent outline-none sm:w-[8.5rem] sm:flex-none"
          />
        </div>

        {/* AUFNR – ô tìm chính */}
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">AUFNR</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a94ad]">
            <SearchIcon />
          </span>
          <input value={v.aufnr} onChange={set("aufnr")} placeholder="Tìm theo AUFNR…" className={`${fieldCls} pl-9`} />
        </label>

        {/* Nút thao tác */}
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={panelId}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold sm:flex-none ${
              open || secondaryCount
                ? "border-[#c9d6f7] bg-[#eef3ff] text-[#1d3f8f]"
                : "border-[#d9e0ec] bg-white text-[#5b6785] hover:border-[#c3cbdc] hover:text-[#0f1a2e]"
            }`}
          >
            <SlidersIcon />
            Bộ lọc khác
            {secondaryCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1d3f8f] px-1.5 text-[11px] font-bold text-white">
                {secondaryCount}
              </span>
            )}
            <ChevronIcon open={open} />
          </button>

          {hasFieldFilter && (
            <button
              type="button"
              disabled={pending}
              onClick={() => apply({ ...v, ...EMPTY_FIELDS })}
              className="h-9 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-[#5b6785] hover:bg-[#eef2f9] hover:text-[#0f1a2e]"
            >
              Xóa lọc
            </button>
          )}

          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1d3f8f] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#2f5bea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f5bea] disabled:cursor-wait disabled:opacity-70 sm:flex-none"
          >
            {!pending && <SearchIcon />}
            {pending ? "Đang tải…" : "Tìm kiếm"}
          </button>
        </div>
      </div>

      {/* ================= Ngăn bộ lọc khác (thu/mở) ================= */}
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <fieldset className="mt-3 grid grid-cols-2 gap-3 border-t border-[#eef1f6] pt-3 md:grid-cols-3 xl:grid-cols-5">
            <legend className="sr-only">Bộ lọc khác</legend>
            <label className="block">
              <span className={labelCls}>Mã hàng</span>
              <input value={v.mahang} onChange={set("mahang")} placeholder="Nhập mã hàng…" className={fieldCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Loại hàng</span>
              <select value={v.productType} onChange={set("productType")} className={`${fieldCls} pr-8`}>
                <option value="">Tất cả</option>
                {productTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                {/* Giữ giá trị đang lọc dù không còn trong danh sách */}
                {v.productType && !productTypes.includes(v.productType) && (
                  <option value={v.productType}>{v.productType}</option>
                )}
              </select>
            </label>
            <label className="block">
              <span className={labelCls}>Mã viết tắt</span>
              <input
                value={v.productMahang}
                onChange={set("productMahang")}
                placeholder="Nhập mã viết tắt…"
                list={listId}
                className={fieldCls}
              />
              <datalist id={listId}>
                {productMahangs.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label className="block">
              <span className={labelCls}>Mã máy</span>
              <select value={v.machine} onChange={set("machine")} className={`${fieldCls} pr-8`}>
                <option value="">Tất cả máy</option>
                {machines.map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelCls}>Khắc lỗi</span>
              <select
                value={v.errorFilter}
                onChange={set("errorFilter")}
                className={`${fieldCls} pr-8 ${v.errorFilter === "yes" ? "border-[#f3c7c7] bg-[#fff6f5] text-[#b42318]" : ""}`}
              >
                <option value="">Tất cả</option>
                <option value="yes">Chỉ mã có lỗi</option>
                <option value="no">Chỉ mã không lỗi</option>
              </select>
            </label>
          </fieldset>
        </div>
      </div>
    </form>
  );
}
