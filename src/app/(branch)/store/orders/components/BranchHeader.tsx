"use client";

import React from "react";
import { ArrowPathIcon } from "@heroicons/react/24/outline";

interface BranchHeaderProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function BranchHeader({
  onRefresh,
  isRefreshing = false,
}: BranchHeaderProps) {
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
      </div>
    </div>
  );
}
