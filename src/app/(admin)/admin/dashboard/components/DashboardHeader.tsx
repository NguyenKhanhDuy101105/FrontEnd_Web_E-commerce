"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDownTrayIcon,
  ChevronDownIcon,
  DocumentTextIcon,
  TableCellsIcon,
} from "@heroicons/react/24/outline";
import { TopBranchItem } from "@/src/services/admin/adminDashboardService";

export type DashboardPeriodKey = "TODAY" | "7_DAYS" | "MONTH" | "QUARTER";

interface DashboardHeaderProps {
  periodKey: DashboardPeriodKey;
  onPeriodChange: (key: DashboardPeriodKey) => void;
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  selectedBranchId: string;
  branches: TopBranchItem[];
  onBranchChange: (branchId: string) => void;
  exportingFormat: string | null;
  onExport: (format: "PDF" | "XLSX") => void;
}

const PERIOD_OPTIONS: { key: DashboardPeriodKey; label: string }[] = [
  { key: "TODAY", label: "Hôm nay" },
  { key: "7_DAYS", label: "7 ngày" },
  { key: "MONTH", label: "Tháng này" },
  { key: "QUARTER", label: "Quý này" },
];

export default function DashboardHeader({
  periodKey,
  onPeriodChange,
  selectedMonth,
  onMonthChange,
  selectedBranchId,
  branches,
  onBranchChange,
  exportingFormat,
  onExport,
}: DashboardHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Tổng quan hệ thống
          </h1>
        </div>
        <p className="text-xs text-slate-500 mt-0.5 truncate">
          Hiệu suất kinh doanh, doanh thu và vận hành toàn chuỗi UrbanMart.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/60">
          {PERIOD_OPTIONS.map((item) => {
            const isActive = periodKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onPeriodChange(item.key)}
                className={`px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-white text-slate-900 font-semibold shadow-2xs"
                    : "text-slate-600 font-medium hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => onMonthChange(e.target.value)}
          className="h-8 text-xs border border-slate-200/90 rounded-lg px-2.5 bg-white font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:border-slate-900 transition-colors cursor-pointer"
        />

        {branches.length > 0 && (
          <select
            value={selectedBranchId}
            onChange={(e) => onBranchChange(e.target.value)}
            className="h-8 text-xs border border-slate-200/90 rounded-lg px-2.5 bg-white font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:border-slate-900 transition-colors cursor-pointer max-w-41.25"
          >
            <option value="">Tất cả chi nhánh</option>
            {branches.map((b) => (
              <option key={b.branchId} value={b.branchId}>
                {b.branchName}
              </option>
            ))}
          </select>
        )}

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            disabled={Boolean(exportingFormat)}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowDownTrayIcon className="w-3.5 h-3.5 text-slate-300" />
            <span>
              {exportingFormat
                ? `Đang xuất ${exportingFormat}...`
                : "Xuất báo cáo"}
            </span>
            <ChevronDownIcon className="w-3 h-3 text-slate-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1.5 w-44 bg-white rounded-xl border border-slate-200/90 shadow-lg py-1 z-30 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExport("XLSX");
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
              >
                <TableCellsIcon className="w-4 h-4 text-emerald-600" />
                <span>Tải file Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExport("PDF");
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
              >
                <DocumentTextIcon className="w-4 h-4 text-rose-500" />
                <span>Tải file PDF (.pdf)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
