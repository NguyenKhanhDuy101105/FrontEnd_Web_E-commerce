"use client";

import React from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

interface UnsavedChangesModalProps {
  isOpen: boolean;
  isSubmitting?: boolean;
  title?: string;
  subtitle?: string;
  description?: React.ReactNode;
  stayLabel?: string;
  discardLabel?: string;
  saveLabel?: string;
  onStay: () => void;
  onDiscard: () => void;
  onSave: () => void;
}

export default function UnsavedChangesModal({
  isOpen,
  isSubmitting = false,
  title = "Chưa lưu thay đổi",
  subtitle,
  description,
  stayLabel = "Ở lại",
  discardLabel = "Không lưu",
  saveLabel = "Lưu lại",
  onStay,
  onDiscard,
  onSave,
}: UnsavedChangesModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl w-full max-w-md shadow-lg border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm sm:text-base font-semibold text-slate-900">
            {title}
          </h3>
          <button
            type="button"
            onClick={onStay}
            disabled={isSubmitting}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer disabled:opacity-50"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 text-xs sm:text-sm text-slate-600 leading-relaxed space-y-1">
          {subtitle && <p className="text-slate-500">{subtitle}</p>}
          <div>
            {description ??
              "Bạn có thay đổi chưa được lưu. Nếu rời khỏi trang này, các chỉnh sửa sẽ bị mất."}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-3 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onDiscard}
            disabled={isSubmitting}
            className="px-3.5 py-2 text-xs sm:text-sm font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            {discardLabel}
          </button>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onStay}
              disabled={isSubmitting}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {stayLabel}
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0d5c3a] hover:bg-[#094229] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Đang lưu..." : saveLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
