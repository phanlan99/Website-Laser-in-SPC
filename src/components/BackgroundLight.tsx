import type { ReactNode } from "react";

/* ==================================================================
   BackgroundLight – nền sáng phẳng cho các trang làm việc (thống kê, bảng…)
   Không animation, không họa tiết trang trí.
   ================================================================== */

type BackgroundLightProps = {
  children?: ReactNode;
  className?: string;
  /** class cho lớp chứa nội dung (vd: flex layout) */
  contentClassName?: string;
};

export default function BackgroundLight({ children, className = "", contentClassName = "" }: BackgroundLightProps) {
  return (
    <div className={`bg-[#eef2f9] text-[#0f1a2e] ${className}`}>
      <div className={contentClassName}>{children}</div>
    </div>
  );
}
