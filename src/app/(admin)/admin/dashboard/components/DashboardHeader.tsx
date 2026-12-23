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
  const [cachedBranches, setCachedBranches] =
    useState<TopBranchItem[]>(branches);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!branches || branches.length === 0) return;
    setCachedBranches((prev) => {
      if (branches.length >= prev.length) {
        return branches;
      }
      const map = new Map<string, TopBranchItem>();
      prev.forEach((b) => map.set(b.branchId, b));
      branches.forEach((b) => map.set(b.branchId, b));
      return Array.from(map.values());
    });
  }, [branches]);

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

  const displayBranches = cachedBranches.length > 0 ? cachedBranches : branches;
  const hasBranches = displayBranches.length > 0;

  return (
    <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3.5">
      <div className="shrink-0">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 whitespace-nowrap">
          Tổng quan hệ thống
        </h1>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 w-full 2xl:w-auto">
        <div className="grid grid-cols-4 lg:inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 w-full lg:w-auto shrink-0">
          {PERIOD_OPTIONS.map((item) => {
            const isActive = periodKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onPeriodChange(item.key)}
                className={`px-2 sm:px-2.5 py-1.5 text-xs sm:text-sm rounded-md text-center transition cursor-pointer whitespace-nowrap ${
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

        <div
          className={`grid gap-2.5 w-full lg:w-auto lg:flex lg:items-center ${
            hasBranches
              ? "grid-cols-2 sm:grid-cols-3"
              : "grid-cols-2 sm:inline-flex"
          }`}
        >
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            className="h-9.5 w-full lg:w-auto text-xs sm:text-sm border border-slate-200 rounded-lg px-2.5 bg-white font-semibold text-slate-700 shadow-2xs hover:border-slate-300 focus:outline-none focus:border-emerald-600 transition cursor-pointer"
          />

          {hasBranches && (
            <select
              value={selectedBranchId}
              onChange={(e) => onBranchChange(e.target.value)}
              className="h-9.5 w-full lg:w-44 text-xs sm:text-sm border border-slate-200 rounded-lg px-2.5 bg-white font-semibold text-slate-700 shadow-2xs hover:border-slate-300 focus:outline-none focus:border-emerald-600 transition cursor-pointer truncate"
            >
              <option value="">Tất cả chi nhánh</option>
              {displayBranches.map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          )}

          <div
            className={`relative ${hasBranches ? "col-span-2 sm:col-span-1" : ""}`}
            ref={dropdownRef}
          >
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="h-9.5 w-full lg:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 text-xs sm:text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg shadow-xs transition cursor-pointer whitespace-nowrap"
            >
              <ArrowDownTrayIcon className="w-4 h-4 stroke-2 shrink-0" />
              <span>
                {exportingFormat
                  ? `Đang xuất ${exportingFormat}...`
                  : "Xuất báo cáo"}
              </span>
              <ChevronDownIcon className="w-3.5 h-3.5 opacity-80 shrink-0" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1.5 w-full sm:w-48 bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 z-30 text-xs sm:text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onExport("XLSX");
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  <TableCellsIcon className="w-4 h-4 text-emerald-600 shrink-0" />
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
                  <DocumentTextIcon className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>Tải file PDF (.pdf)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
