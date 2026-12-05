"use client";

import React from "react";
import { ArrowPathIcon, PlusIcon } from "@heroicons/react/24/outline";

interface BranchHeaderProps {
  onOpenAddModal: () => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export default function BranchHeader({
  onOpenAddModal,
  onRefresh,
  isRefreshing = false,
}: BranchHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Quản lý chuỗi chi nhánh
        </h1>
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Làm mới danh sách"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold shadow-2xs transition cursor-pointer"
        >
          <ArrowPathIcon
            className={`w-4 h-4 text-slate-600 ${
              isRefreshing ? "animate-spin" : ""
            }`}
          />
          <span>Làm mới</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
        >
          <PlusIcon className="w-4 h-4 stroke-2" />
          <span>Thêm chi nhánh mới</span>
        </button>
      </div>
    </div>
  );
}
