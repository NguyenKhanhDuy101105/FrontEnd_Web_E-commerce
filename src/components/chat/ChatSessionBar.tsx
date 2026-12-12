"use client";

import { PlusIcon, ClockIcon } from "@heroicons/react/24/outline";
import { ChatSessionItem } from "@/src/services/customer/aiService";

interface ChatSessionBarProps {
  sessions: ChatSessionItem[];
  activeSessionId: string;
  isLoadingSessions: boolean;
  onSelectSession: (sessionId: string) => void;
  onNewChat: () => void;
}

export default function ChatSessionBar({
  sessions,
  activeSessionId,
  isLoadingSessions,
  onSelectSession,
  onNewChat,
}: ChatSessionBarProps) {
  return (
    <div className="px-3.5 py-2 bg-white border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <ClockIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <select
          value={
            sessions.some((s) => s.sessionId === activeSessionId)
              ? activeSessionId
              : ""
          }
          onChange={(e) => {
            if (e.target.value) onSelectSession(e.target.value);
          }}
          disabled={isLoadingSessions}
          aria-label="Chọn phiên trò chuyện"
          className="w-full text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-emerald-500 truncate cursor-pointer"
        >
          <option value="">
            {isLoadingSessions
              ? "Đang tải lịch sử..."
              : "Cuộc trò chuyện hiện tại"}
          </option>
          {sessions.map((session) => (
            <option key={session.sessionId} value={session.sessionId}>
              {session.title || "Cuộc trò chuyện AI"}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={onNewChat}
        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
        title="Bắt đầu cuộc trò chuyện mới"
      >
        <PlusIcon className="w-3.5 h-3.5" />
        <span>Chat mới</span>
      </button>
    </div>
  );
}
