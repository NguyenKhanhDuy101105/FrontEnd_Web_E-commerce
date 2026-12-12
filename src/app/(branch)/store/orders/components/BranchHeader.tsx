"use client";

import React from "react";
import { ArrowPathIcon, CalendarDaysIcon } from "@heroicons/react/24/outline";

interface BranchHeaderProps {
  selectedDate: string;
  minDate: string;
  maxDate: string;
  onDateChange: (date: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function BranchHeader({
  selectedDate,
  minDate,
  maxDate,
  onDateChange,
  onRefresh,
  isRefreshing = false,
}: BranchHeaderProps) {
  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextDate = e.target.value;
    if (!nextDate) return;

    if (nextDate < minDate) {
      onDateChange(minDate);
      return;
    }
    if (nextDate > maxDate) {
      onDateChange(maxDate);
      return;
    }
    onDateChange(nextDate);
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight mt-1">
          Quản lý đơn hàng
        </h1>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Làm mới danh sách đơn hàng"
          className="px-3.5 py-2 bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold rounded-lg shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowPathIcon
            className={`w-4 h-4 text-slate-600 ${
              isRefreshing ? "animate-spin" : ""
            }`}
          />
          <span>Làm mới</span>
        </button>

        <div className="relative flex items-center bg-white border border-slate-200 rounded-lg shadow-2xs px-3 py-1.5 hover:border-slate-300 focus-within:border-emerald-600 focus-within:ring-1 focus-within:ring-emerald-600 transition">
          <CalendarDaysIcon className="w-4 h-4 text-emerald-700 mr-2 shrink-0 pointer-events-none" />
          <input
            type="date"
            aria-label="Chọn ngày xem đơn hàng"
            value={selectedDate}
            min={minDate}
            max={maxDate}
            onChange={handleDateInputChange}
            className="text-xs sm:text-sm font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
