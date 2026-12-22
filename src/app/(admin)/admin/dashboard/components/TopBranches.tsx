"use client";

import React from "react";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { TopBranchesData } from "@/src/services/admin/adminDashboardService";

interface TopBranchesProps {
  data: TopBranchesData | null;
  selectedMonth: string;
  selectedBranchId?: string;
  loading: boolean;
  onSelectBranch?: (branchId: string) => void;
}

export default function TopBranches({
  data,
  selectedMonth,
  selectedBranchId,
  loading,
  onSelectBranch,
}: TopBranchesProps) {
  const items = data?.items || [];
  const totalBranches = data?.totalBranches ?? items.length;

  return (
    <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between h-full space-y-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Top Chi nhánh Doanh thu
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Xếp hạng hiệu suất tháng {selectedMonth || "hiện tại"}
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full tabular-nums shrink-0">
            Top {items.length} / {totalBranches}
          </span>
        </div>

        {loading && items.length === 0 ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-14 bg-slate-100 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-xs sm:text-sm text-slate-500">
            Chưa có dữ liệu xếp hạng chi nhánh.
          </div>
        ) : (
          <div className="space-y-2.5 text-xs sm:text-sm">
            {items.map((item) => {
              const isSelected = selectedBranchId === item.branchId;
              return (
                <div
                  key={item.branchId}
                  onClick={() => onSelectBranch?.(item.branchId)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-lg border transition cursor-pointer ${
                    isSelected
                      ? "bg-emerald-50/70 border-emerald-300"
                      : "bg-slate-50/80 border-slate-200/60 hover:bg-slate-100/70"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs shrink-0 tabular-nums ${
                        item.rank === 1
                          ? "bg-emerald-700 text-white"
                          : "bg-white border border-slate-200 text-slate-700"
                      }`}
                    >
                      {item.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {item.branchName}
                        {item.addressShort && (
                          <span className="text-xs text-slate-500 font-normal ml-1.5">
                            {item.addressShort}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                        <span>{item.kpiPercent}% KPI</span>
                        <span className="mx-1.5 text-slate-300">•</span>
                        <span
                          className={
                            item.momGrowthPercent >= 0
                              ? "text-emerald-700 font-semibold"
                              : "text-rose-600 font-semibold"
                          }
                        >
                          {item.momGrowthPercent >= 0 ? "+" : ""}
                          {item.momGrowthPercent}% MoM
                        </span>
                      </p>
                    </div>
                  </div>

                  <span className="font-bold text-slate-900 text-sm shrink-0 tabular-nums">
                    {(item.revenue || 0).toLocaleString("vi-VN")} đ
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs sm:text-sm">
        <span className="text-slate-500 tabular-nums">
          Tổng {totalBranches} siêu thị toàn quốc
        </span>
        {selectedBranchId ? (
          <button
            type="button"
            onClick={() => onSelectBranch?.("")}
            className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold transition cursor-pointer"
          >
            <span>Bỏ lọc chi nhánh</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="text-slate-500 text-xs">
            Chọn chi nhánh để lọc nhanh
          </span>
        )}
      </div>
    </div>
  );
}
