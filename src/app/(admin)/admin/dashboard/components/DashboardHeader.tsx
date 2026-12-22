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
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Tổng quan hệ thống
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
          {PERIOD_OPTIONS.map((item) => {
            const isActive = periodKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onPeriodChange(item.key)}
                className={`px-3 py-1.5 text-xs sm:text-sm rounded-md transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-white text-slate-900 font-bold shadow-2xs"
                    : "text-slate-600 font-semibold hover:text-slate-900"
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
          className="h-9.5 text-xs sm:text-sm border border-slate-200 rounded-lg px-3 bg-white font-semibold text-slate-700 shadow-2xs hover:border-slate-300 focus:outline-none focus:border-emerald-600 transition cursor-pointer"
        />

        {branches.length > 0 && (
          <select
            value={selectedBranchId}
            onChange={(e) => onBranchChange(e.target.value)}
            className="h-9.5 text-xs sm:text-sm border border-slate-200 rounded-lg px-3 bg-white font-semibold text-slate-700 shadow-2xs hover:border-slate-300 focus:outline-none focus:border-emerald-600 transition cursor-pointer max-w-48"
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
            className="h-9.5 inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg shadow-xs transition cursor-pointer whitespace-nowrap"
          >
            <ArrowDownTrayIcon className="w-4 h-4 stroke-2" />
            <span>
              {exportingFormat
                ? `Đang xuất ${exportingFormat}...`
                : "Xuất báo cáo"}
            </span>
            <ChevronDownIcon className="w-3.5 h-3.5 opacity-80" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 z-30 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExport("XLSX");
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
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
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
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
