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
    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/70 flex flex-col justify-between h-full space-y-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Top Chi nhánh Doanh thu
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Xếp hạng hiệu suất tháng {selectedMonth || "hiện tại"}
            </p>
          </div>
          <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full tabular-nums shrink-0">
            Top {items.length} / {totalBranches}
          </span>
        </div>

        {loading && items.length === 0 ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-12 bg-slate-100 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            Chưa có dữ liệu xếp hạng chi nhánh.
          </div>
        ) : (
          <div className="space-y-2 text-xs">
            {items.map((item) => {
              const isSelected = selectedBranchId === item.branchId;
              return (
                <div
                  key={item.branchId}
                  onClick={() => onSelectBranch?.(item.branchId)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-emerald-50/60 border-emerald-300"
                      : "bg-slate-50/70 border-transparent hover:bg-slate-100/70"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center font-semibold text-xs shrink-0 tabular-nums ${
                        item.rank === 1
                          ? "bg-slate-900 text-white"
                          : "bg-white border border-slate-200 text-slate-600"
                      }`}
                    >
                      {item.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {item.branchName}
                        {item.addressShort && (
                          <span className="text-[11px] text-slate-400 font-normal ml-1.5">
                            {item.addressShort}
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        <span>{item.kpiPercent}% KPI</span>
                        <span className="mx-1.5 text-slate-300">•</span>
                        <span
                          className={
                            item.momGrowthPercent >= 0
                              ? "text-emerald-600 font-medium"
                              : "text-rose-500 font-medium"
                          }
                        >
                          {item.momGrowthPercent >= 0 ? "+" : ""}
                          {item.momGrowthPercent}% MoM
                        </span>
                      </p>
                    </div>
                  </div>

                  <span className="font-semibold text-slate-900 text-sm shrink-0 tabular-nums">
                    {(item.revenue || 0).toLocaleString("vi-VN")} đ
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs">
        <span className="text-slate-400 tabular-nums">
          Tổng {totalBranches} siêu thị toàn quốc
        </span>
        {selectedBranchId ? (
          <button
            type="button"
            onClick={() => onSelectBranch?.("")}
            className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-950 font-medium transition-colors cursor-pointer"
          >
            <span>Bỏ lọc chi nhánh</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="text-slate-400 text-[11px]">
            Chọn chi nhánh để lọc nhanh
          </span>
        )}
      </div>
    </div>
  );
}
