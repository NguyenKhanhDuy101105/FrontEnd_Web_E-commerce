"use client";

import React from "react";
import { StarIcon } from "@heroicons/react/24/solid";

interface BranchReviewFilterProps {
  selectedType: "ALL" | "ORDER" | "PRODUCT";
  selectedRating: number | undefined;
  onTypeChange: (type: "ALL" | "ORDER" | "PRODUCT") => void;
  onRatingChange: (rating: number | undefined) => void;
}

const REVIEW_TYPES: { key: "ALL" | "ORDER" | "PRODUCT"; label: string }[] = [
  { key: "ALL", label: "Tất cả" },
  { key: "ORDER", label: "Đơn hàng" },
  { key: "PRODUCT", label: "Sản phẩm" },
];

export default function BranchReviewFilter({
  selectedType,
  selectedRating,
  onTypeChange,
  onRatingChange,
}: BranchReviewFilterProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 sm:p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="grid grid-cols-3 md:inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold w-full md:w-auto">
        {REVIEW_TYPES.map((tab) => {
          const isActive = selectedType === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTypeChange(tab.key)}
              className={`px-3 md:px-3.5 py-2 md:py-1.5 rounded-lg whitespace-nowrap text-center transition cursor-pointer ${
                isActive
                  ? "bg-white text-emerald-800 font-bold shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-5 md:flex items-center gap-1.5 w-full md:w-auto">
        {[5, 4, 3, 2, 1].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() =>
              onRatingChange(selectedRating === star ? undefined : star)
            }
            className={`px-2 md:px-2.5 py-1.5 md:py-1 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap transition cursor-pointer ${
              selectedRating === star
                ? "bg-amber-400 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span>{star}</span>
            <StarIcon className="w-3.5 h-3.5 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
