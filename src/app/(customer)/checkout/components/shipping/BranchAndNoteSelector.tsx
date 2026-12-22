"use client";

import React from "react";
import { MapPinIcon, PhoneIcon, CheckIcon } from "@heroicons/react/24/solid";

export interface BranchNearby {
  id: string;
  name: string;
  address: string;
  phone?: string;
  distanceKm?: number;
  lat?: number;
  lng?: number;
}

interface BranchAndNoteSelectorProps {
  branches: BranchNearby[];
  loading?: boolean;
  selectedBranchId: string;
  note: string;
  maxDistanceKm?: number;
  outOfRangeMessage?: string | null;
  onSelectBranch: (branch: BranchNearby) => void;
  onChangeNote: (note: string) => void;
}

export default function BranchAndNoteSelector({
  branches,
  loading = false,
  selectedBranchId,
  note,
  maxDistanceKm = 40,
  outOfRangeMessage = null,
  onSelectBranch,
  onChangeNote,
}: BranchAndNoteSelectorProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <h3 className="font-bold text-xs sm:text-sm text-slate-800">
          Giao từ (Các cơ sở gần bạn)
        </h3>

        {outOfRangeMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium leading-relaxed">
            {outOfRangeMessage}
          </div>
        )}

        {loading ? (
          <div className="p-4 text-xs text-slate-400">
            Đang tải danh sách chi nhánh...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {branches.map((branch) => {
              const isOverMaxDistance =
                typeof branch.distanceKm === "number" &&
                branch.distanceKm > maxDistanceKm;
              const isSelected =
                !isOverMaxDistance && branch.id === selectedBranchId;

              return (
                <div
                  key={branch.id}
                  onClick={() => {
                    if (isOverMaxDistance) return;
                    onSelectBranch(branch);
                  }}
                  title={
                    isOverMaxDistance
                      ? `Chi nhánh cách ${branch.distanceKm?.toFixed(1)} km, vượt quá bán kính giao hàng ${maxDistanceKm} km`
                      : undefined
                  }
                  className={`relative p-3.5 rounded-xl border transition-all overflow-hidden ${
                    isOverMaxDistance
                      ? "border-slate-200 bg-slate-100/80 opacity-60 cursor-not-allowed"
                      : isSelected
                        ? "border-2 border-[#0d5c3a] bg-emerald-50/15 shadow-xs cursor-pointer"
                        : "border-slate-200 bg-white hover:border-emerald-400 cursor-pointer"
                  }`}
                >
                  {isSelected && (
                    <div className="w-6 h-6 bg-[#0d5c3a] text-white rounded-bl-lg flex items-center justify-center absolute top-0 right-0">
                      <CheckIcon className="w-3.5 h-3.5 stroke-2" />
                    </div>
                  )}

                  <div className="flex items-center flex-wrap gap-2 pr-6">
                    <h4
                      className={`font-bold text-xs ${
                        isOverMaxDistance ? "text-slate-500" : "text-slate-900"
                      }`}
                    >
                      {branch.name}
                    </h4>

                    {typeof branch.distanceKm === "number" && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isOverMaxDistance
                            ? "bg-rose-100 text-rose-700"
                            : "bg-emerald-100/80 text-[#0d5c3a]"
                        }`}
                      >
                        {branch.distanceKm.toFixed(1)} km
                      </span>
                    )}

                    {isOverMaxDistance && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 text-slate-600">
                        Quá {maxDistanceKm}km
                      </span>
                    )}
                  </div>

                  {branch.phone && (
                    <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1.5">
                      <PhoneIcon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span>{branch.phone}</span>
                    </p>
                  )}

                  <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                    <MapPinIcon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{branch.address}</span>
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-800">
          Ghi chú cho đơn hàng
        </label>
        <textarea
          value={note}
          onChange={(e) => onChangeNote(e.target.value)}
          placeholder="Ví dụ: Đóng gói cẩn thận giúp tôi..."
          rows={3}
          className="w-full p-3 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all text-slate-800"
        />
      </div>
    </div>
  );
}
