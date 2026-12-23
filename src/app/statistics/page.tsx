import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";
import BackgroundLight from "@/components/BackgroundLight";
import {
  DataSkeleton,
  FilterSkeleton,
  StatisticsData,
  StatisticsFilter,
  StatisticsRange,
} from "@/components/statistics/StatisticsContent";
import type { HistorySearchParams } from "@/lib/history";
import { appFont } from "@/lib/fonts";

type PageProps = {
  searchParams: Promise<HistorySearchParams>;
};

/**
 * Trang thống kê: thanh tiêu đề cố định (nền trắng, sát sidebar) → bộ lọc → thẻ số liệu → biểu đồ → bảng
 * Phần động (đọc URL, truy vấn DB) nằm trong <Suspense> theo yêu cầu của cacheComponents.
 */
export default function StatisticsPage({ searchParams }: PageProps) {
  return (
    <div className="min-h-screen bg-[#eef2f9] lg:flex">
      <Sidebar />
      <main className="min-w-0 flex-1">
        {/* Thanh tiêu đề: cố định khi cuộn (desktop). Mobile đã có thanh menu cố định của Sidebar. */}
        <header
          className={`${appFont.className} relative z-20 flex h-16 items-center justify-between gap-3 border-b border-[#e3e8f2] bg-white px-4 text-[#0f1a2e] shadow-[0_4px_14px_-8px_rgba(15,26,46,.18)] sm:px-6 lg:sticky lg:top-0 xl:px-8`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d3f8f] text-white shadow-sm"
              aria-hidden
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                <path d="M3 21h18M6 17v-6M11 17V6M16 17v-4M20 17V8" />
              </svg>
            </span>
            <h1 className="truncate text-lg font-bold text-[#0f1a2e] sm:text-xl">Thống kê khắc laser</h1>
            <span className="hidden shrink-0 rounded-full border border-[#ecdcbc] bg-[#f7efdf] px-2.5 py-0.5 text-[11px] font-semibold text-[#86662c] md:inline">
              Theo mã AUFNR
            </span>
          </div>

          <Suspense fallback={null}>
            <StatisticsRange searchParams={searchParams} />
          </Suspense>
        </header>

        <BackgroundLight
          contentClassName={`${appFont.className} flex flex-col gap-4 p-4 pb-10 sm:p-6 sm:pb-12 xl:px-8`}
        >
          <Suspense fallback={<FilterSkeleton />}>
            <StatisticsFilter searchParams={searchParams} />
          </Suspense>

          <Suspense fallback={<DataSkeleton />}>
            <StatisticsData searchParams={searchParams} />
          </Suspense>
        </BackgroundLight>
      </main>
    </div>
  );
}
