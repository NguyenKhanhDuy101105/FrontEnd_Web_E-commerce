"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";

export default function BranchChatsPage() {
  const router = useRouter();

  return (
    <div className="h-[calc(100vh-65px)] bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-white rounded-xl border border-slate-200 p-6 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
          <ChatBubbleLeftRightIcon className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-base font-bold text-slate-800">
            Tính năng đang phát triển
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Chức năng nhắn tin hỗ trợ khách hàng hiện chưa khả dụng và sẽ được
            cập nhật trong thời gian tới.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
        >
          Quay lại
        </button>
      </div>
    </div>
  );
}
