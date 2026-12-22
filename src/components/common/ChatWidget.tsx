"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import axios from "axios";
import {
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  ArrowUpIcon,
} from "@heroicons/react/24/outline";
import {
  aiService,
  ChatSuggestedProduct,
  ChatSuggestedVoucher,
  ChatSessionItem,
  SendChatMessageData,
  ChatComparisonTable,
  ChatSuggestedOrder,
  RecipeSuggestionItem,
} from "@/src/services/customer/aiService";
import { cartService } from "@/src/services/customer/cartService";
import { useBranch } from "@/src/context/BranchContext";
import { useCart } from "@/src/context/CartContext";
import { showToast } from "@/src/utils/toast";
import { chatStorage } from "@/src/utils/chatStorage";
import { Message } from "@/src/types/chat";
import ChatHeader from "../chat/ChatHeader";
import ChatSessionBar from "../chat/ChatSessionBar";
import FormattedMessageContent from "../chat/FormattedMessageContent";
import ProductSuggestionCards from "../chat/ProductSuggestionCards";
import RecipeSuggestionCards from "../chat/RecipeSuggestionCards";
import ProductComparisonCard from "../chat/ProductComparisonCard";
import VoucherSuggestionCards from "../chat/VoucherSuggestionCards";
import OrderStatusCards from "../chat/OrderStatusCards";
import ChatInputArea from "../chat/ChatInputArea";

export interface ExtendedChatMessage extends Message {
  type?: string;
  suggestedRecipes?: RecipeSuggestionItem[];
  comparisonTable?: ChatComparisonTable | null;
  suggestedOrders?: ChatSuggestedOrder[];
}

const INITIAL_VISIBLE_COUNT = 20;
const LOAD_MORE_STEP = 20;

const QUICK_PROMPTS = [
  "Cho tôi nguyên liệu làm món bò kho",
  "Đơn hàng của mình đang 180k dùng được mã nào?",
  "Đơn hàng gần nhất của mình đang giao tới đâu?",
  "Sản phẩm nào đang giảm giá hôm nay?",
];

const INITIAL_AI_MESSAGES: ExtendedChatMessage[] = [
  {
    id: "ai-init-1",
    sender: "bot",
    text: "Xin chào! Trợ lý AI UrbanMart có thể tìm sản phẩm, gợi ý món ăn, so sánh giá, săn voucher hoặc tra cứu đơn hàng giúp bạn hôm nay?",
    timestamp: "10:00",
  },
];

function generateMessageId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function formatMessageTime(isoOrTime?: string): string {
  if (!isoOrTime) {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  const parsed = new Date(isoOrTime);
  if (Number.isNaN(parsed.getTime())) return isoOrTime;
  return parsed.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function mapApiMessageToUi(item: SendChatMessageData): ExtendedChatMessage {
  const isUser = item.sender?.toUpperCase() === "USER";
  return {
    id: item.messageId || generateMessageId(isUser ? "ai-user" : "ai-bot"),
    sender: isUser ? "user" : "bot",
    text: item.replyText || "",
    timestamp: formatMessageTime(item.timestamp),
    type: item.type,
    suggestedProducts: item.suggestedProducts || [],
    suggestedRecipes: item.suggestedRecipes || [],
    suggestions: item.suggestedRecipes || [],
    comparisonTable: item.comparisonTable || null,
    suggestedVouchers: item.suggestedVouchers || [],
    suggestedOrders: item.suggestedOrders || [],
    quickReplies: item.quickReplies || [],
  };
}

export default function ChatWidget() {
  const router = useRouter();
  const pathname = usePathname();
  const { branchId } = useBranch();
  const { refreshCart } = useCart();

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [chatMode, setChatMode] = useState<"ai" | "staff">("ai");
  const [inputMessage, setInputMessage] = useState<string>("");
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState<boolean>(false);

  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState<boolean>(false);
  const [aiSessionId, setAiSessionId] = useState<string>(() =>
    typeof window !== "undefined" ? chatStorage.getOrCreateSessionId("ai") : "",
  );
  const [aiMessages, setAiMessages] =
    useState<ExtendedChatMessage[]>(INITIAL_AI_MESSAGES);
  const [visibleCount, setVisibleCount] = useState<number>(
    INITIAL_VISIBLE_COUNT,
  );

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const hasPreloadedRef = useRef<boolean>(false);
  const scrollBehaviorRef = useRef<"instant" | "smooth" | "none">("instant");

  const scrollToBottom = useCallback((behavior: "instant" | "smooth") => {
    const container = messagesContainerRef.current;
    if (!container) return;

    if (behavior === "instant") {
      container.scrollTop = container.scrollHeight;
    } else {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, []);

  const checkAuth = useCallback((): boolean => {
    if (typeof window === "undefined") return false;
    const token =
      localStorage.getItem("accessToken") || localStorage.getItem("token");

    if (!token) {
      showToast.error("Vui lòng đăng nhập để sử dụng tính năng hỗ trợ chat!");
      router.push(`/auth/login?redirect=${encodeURIComponent(pathname)}`);
      return false;
    }
    return true;
  }, [pathname, router]);

  const loadSessionMessages = useCallback(async (targetSessionId: string) => {
    try {
      setIsHistoryLoading(true);
      const res = await aiService.getSessionMessages(targetSessionId);
      const history = res?.data || [];
      scrollBehaviorRef.current = "instant";
      setVisibleCount(INITIAL_VISIBLE_COUNT);

      if (history.length > 0) {
        setAiMessages(history.map(mapApiMessageToUi));
      } else {
        setAiMessages(INITIAL_AI_MESSAGES);
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        const freshId = crypto.randomUUID();
        setAiSessionId(freshId);
        chatStorage.saveSessionId("ai", freshId);
        scrollBehaviorRef.current = "instant";
        setAiMessages(INITIAL_AI_MESSAGES);
      }
    } finally {
      setIsHistoryLoading(false);
    }
  }, []);

  const refreshSessionsList = useCallback(async () => {
    try {
      setIsLoadingSessions(true);
      const res = await aiService.getSessions();
      const list = res?.data || [];
      setSessions(list);
      return list;
    } catch {
      return [];
    } finally {
      setIsLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || hasPreloadedRef.current) return;
    const token =
      localStorage.getItem("accessToken") || localStorage.getItem("token");
    if (!token) return;

    hasPreloadedRef.current = true;

    const preloadLatestSession = async () => {
      const list = await refreshSessionsList();
      if (list.length > 0) {
        const latestSession = list[0];
        setAiSessionId(latestSession.sessionId);
        chatStorage.saveSessionId("ai", latestSession.sessionId);
        await loadSessionMessages(latestSession.sessionId);
      }
    };

    preloadLatestSession();
  }, [refreshSessionsList, loadSessionMessages]);

  useEffect(() => {
    if (!isOpen || chatMode !== "ai") return;
    if (scrollBehaviorRef.current === "none") return;

    const behavior = scrollBehaviorRef.current;
    scrollBehaviorRef.current = "none";

    requestAnimationFrame(() => {
      scrollToBottom(behavior);
    });
  }, [isOpen, chatMode, aiMessages, isAiLoading, scrollToBottom]);

  const handleToggleWidget = () => {
    if (!isOpen) {
      if (!checkAuth()) return;
      scrollBehaviorRef.current = "instant";
    }
    setIsOpen((prev) => !prev);
  };

  const handleSwitchMode = (mode: "ai" | "staff") => {
    if (!checkAuth()) return;
    if (mode === "ai") {
      scrollBehaviorRef.current = "instant";
    }
    setChatMode(mode);
  };

  const handleSelectSession = async (selectedId: string) => {
    setAiSessionId(selectedId);
    chatStorage.saveSessionId("ai", selectedId);
    await loadSessionMessages(selectedId);
  };

  const handleNewChat = () => {
    const freshSessionId = crypto.randomUUID();
    setAiSessionId(freshSessionId);
    chatStorage.saveSessionId("ai", freshSessionId);
    setVisibleCount(INITIAL_VISIBLE_COUNT);
    scrollBehaviorRef.current = "instant";
    setAiMessages(INITIAL_AI_MESSAGES);
  };

  const handleLoadOlderMessages = () => {
    const container = messagesContainerRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;

    scrollBehaviorRef.current = "none";
    setVisibleCount((prev) => prev + LOAD_MORE_STEP);

    requestAnimationFrame(() => {
      if (container) {
        const newScrollHeight = container.scrollHeight;
        container.scrollTop += newScrollHeight - prevScrollHeight;
      }
    });
  };

  const sendToAi = async (promptText: string) => {
    if (!promptText.trim() || isAiLoading) return;
    if (!checkAuth()) return;

    const cleanQuery = promptText.trim();
    const userMsg: ExtendedChatMessage = {
      id: generateMessageId("ai-user"),
      sender: "user",
      text: cleanQuery,
      timestamp: formatMessageTime(),
    };

    scrollBehaviorRef.current = "smooth";
    setAiMessages((prev) => [...prev, userMsg]);
    setVisibleCount((prev) => prev + 1);
    setInputMessage("");
    setIsAiLoading(true);

    const activeSessionId =
      aiSessionId || chatStorage.getOrCreateSessionId("ai");
    const isFirstMessageInSession = !sessions.some(
      (s) => s.sessionId === activeSessionId,
    );

    try {
      const response = await aiService.sendMessage({
        mode: "AI",
        sessionId: activeSessionId,
        branchId: branchId || "",
        message: cleanQuery,
      });

      const chatData = response?.data;
      if (chatData) {
        if (chatData.sessionId && chatData.sessionId !== activeSessionId) {
          setAiSessionId(chatData.sessionId);
          chatStorage.saveSessionId("ai", chatData.sessionId);
        }

        scrollBehaviorRef.current = "smooth";
        setAiMessages((prev) => [...prev, mapApiMessageToUi(chatData)]);
        setVisibleCount((prev) => prev + 1);

        if (isFirstMessageInSession) {
          refreshSessionsList();
        }
      }
    } catch (error) {
      let errorText =
        "Hệ thống AI đang bận hoặc mất kết nối. Bạn vui lòng thử lại sau giây lát nhé!";

      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        if (status === 429) {
          errorText =
            "Bạn đang gửi tin nhắn hơi nhanh. Vui lòng chờ vài giây rồi thử lại nhé!";
        } else if (status === 403) {
          errorText = "Phiên trò chuyện không hợp lệ. Đang tạo phiên mới...";
          handleNewChat();
        }
      }

      scrollBehaviorRef.current = "smooth";
      setAiMessages((prev) => [
        ...prev,
        {
          id: generateMessageId("ai-err"),
          sender: "bot",
          text: errorText,
          timestamp: formatMessageTime(),
          isError: true,
        },
      ]);
      setVisibleCount((prev) => prev + 1);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (chatMode === "staff") return;
    if (!inputMessage.trim() || !checkAuth()) return;
    await sendToAi(inputMessage);
  };

  const handleQuickPrompt = async (promptText: string) => {
    if (!checkAuth()) return;
    await sendToAi(promptText);
  };

  const handleQuickAddProduct = async (product: ChatSuggestedProduct) => {
    if (!product.inStock) {
      showToast.error("Sản phẩm hiện tạm hết hàng tại chi nhánh này!");
      return;
    }
    if (!branchId) {
      showToast.error("Vui lòng chọn chi nhánh trước khi thêm vào giỏ hàng!");
      return;
    }
    try {
      await cartService.addToCart({
        branchId,
        productId: product.id,
        quantity: 1,
      });
      await refreshCart();
      showToast.success(`Đã thêm "${product.name}" vào giỏ hàng!`);
    } catch {
      showToast.error("Không thể thêm sản phẩm vào giỏ hàng!");
    }
  };

  const handleCopyVoucher = (voucher: ChatSuggestedVoucher) => {
    navigator.clipboard.writeText(voucher.code);
    showToast.success(`Đã sao chép mã ${voucher.code}!`);
  };

  const hiddenMessagesCount = Math.max(0, aiMessages.length - visibleCount);
  const visibleMessages =
    hiddenMessagesCount > 0 ? aiMessages.slice(-visibleCount) : aiMessages;

  return (
    <>
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-120">
        <button
          type="button"
          onClick={handleToggleWidget}
          aria-label="Mở cửa sổ hỗ trợ"
          className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-linear-to-r from-emerald-500 to-teal-600 text-white shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer group"
        >
          {!isOpen && (
            <span className="absolute -inset-1 rounded-full bg-emerald-400/40 animate-ping pointer-events-none" />
          )}

          {!isOpen && (
            <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-rose-500 border-2 border-white rounded-full" />
          )}

          {isOpen ? (
            <XMarkIcon className="w-6 h-6 sm:w-7 sm:h-7 text-white transition-transform duration-300 rotate-90" />
          ) : (
            <ChatBubbleLeftRightIcon className="w-6 h-6 sm:w-7 sm:h-7 text-white group-hover:rotate-12 transition-transform duration-300" />
          )}
        </button>
      </div>

      <div
        className={`fixed bottom-20 right-3 left-3 sm:left-auto sm:bottom-24 sm:right-6 z-200 sm:w-100 md:w-107.5 h-[75dvh] sm:h-145 max-h-[calc(100dvh-6.5rem)] bg-white rounded-2xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden origin-bottom-right transition-all duration-200 ease-out ${
          isOpen
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-95 translate-y-4 pointer-events-none"
        }`}
      >
        <ChatHeader
          chatMode={chatMode}
          onSwitchMode={handleSwitchMode}
          onClose={() => setIsOpen(false)}
        />

        {chatMode === "staff" ? (
          <div className="flex-1 min-h-0 p-6 bg-slate-50 flex flex-col items-center justify-center text-center">
            <p className="text-sm font-semibold text-slate-700">
              Tính năng đang phát triển
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-65">
              Chat trực tiếp với nhân viên chi nhánh sẽ sớm được cập nhật. Bạn
              có thể dùng Trợ lý AI để được hỗ trợ ngay.
            </p>
            <button
              type="button"
              onClick={() => setChatMode("ai")}
              className="mt-4 px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              Chuyển sang Trợ lý AI
            </button>
          </div>
        ) : (
          <>
            <ChatSessionBar
              sessions={sessions}
              activeSessionId={aiSessionId}
              isLoadingSessions={isLoadingSessions}
              onSelectSession={handleSelectSession}
              onNewChat={handleNewChat}
            />

            <div
              ref={messagesContainerRef}
              className="flex-1 min-h-0 p-3.5 sm:p-4 overflow-y-auto overflow-x-hidden bg-slate-50 space-y-3"
            >
              {isHistoryLoading ? (
                <div className="space-y-3 py-2">
                  <div className="h-12 w-3/4 bg-slate-200/70 rounded-2xl animate-pulse" />
                  <div className="h-10 w-1/2 ml-auto bg-emerald-100/70 rounded-2xl animate-pulse" />
                  <div className="h-24 w-4/5 bg-slate-200/70 rounded-2xl animate-pulse" />
                </div>
              ) : (
                <>
                  {hiddenMessagesCount > 0 && (
                    <div className="flex justify-center pb-1">
                      <button
                        type="button"
                        onClick={handleLoadOlderMessages}
                        className="px-3 py-1 rounded-full bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-medium flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                      >
                        <ArrowUpIcon className="w-3 h-3" />
                        <span>
                          Xem thêm{" "}
                          {Math.min(LOAD_MORE_STEP, hiddenMessagesCount)} tin
                          nhắn cũ hơn
                        </span>
                      </button>
                    </div>
                  )}

                  {visibleMessages.map((msg) => {
                    if (msg.sender === "system") {
                      return (
                        <div
                          key={msg.id}
                          className="text-center my-2 px-3 py-1.5 bg-slate-200/80 rounded-xl text-[11px] font-medium text-slate-600"
                        >
                          {msg.text}
                        </div>
                      );
                    }

                    const isUser = msg.sender === "user";
                    const recipes =
                      msg.suggestedRecipes || msg.suggestions || [];
                    const hasRichCards =
                      !isUser &&
                      (recipes.length > 0 ||
                        Boolean(msg.suggestedProducts?.length) ||
                        Boolean(msg.comparisonTable?.rows?.length) ||
                        Boolean(msg.suggestedVouchers?.length) ||
                        Boolean(msg.suggestedOrders?.length));

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isUser ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`${
                            hasRichCards
                              ? "w-full sm:max-w-[94%]"
                              : "max-w-[88%] sm:max-w-[85%]"
                          } p-3 text-xs overflow-hidden space-y-2.5 ${
                            isUser
                              ? "bg-emerald-600 text-white rounded-2xl rounded-tr-xs shadow-xs"
                              : msg.isError
                                ? "bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl rounded-tl-xs shadow-xs"
                                : "bg-white text-slate-800 border border-slate-200/80 rounded-2xl rounded-tl-xs shadow-xs"
                          }`}
                        >
                          <FormattedMessageContent
                            text={msg.text}
                            isUser={isUser}
                          />

                          {!isUser && (
                            <>
                              <ProductComparisonCard
                                table={msg.comparisonTable}
                              />

                              {recipes.length > 0 && (
                                <RecipeSuggestionCards suggestions={recipes} />
                              )}

                              <ProductSuggestionCards
                                products={msg.suggestedProducts || []}
                                onAddToCart={handleQuickAddProduct}
                              />

                              <VoucherSuggestionCards
                                vouchers={msg.suggestedVouchers || []}
                                onCopyVoucher={handleCopyVoucher}
                              />

                              <OrderStatusCards orders={msg.suggestedOrders} />
                            </>
                          )}

                          {!isUser &&
                            msg.quickReplies &&
                            msg.quickReplies.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {msg.quickReplies.map((reply, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => sendToAi(reply)}
                                    className="px-2.5 py-1 rounded-full border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-700 font-semibold text-[11px] cursor-pointer transition-colors"
                                  >
                                    {reply}
                                  </button>
                                ))}
                              </div>
                            )}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1">
                          {msg.timestamp}
                        </span>
                      </div>
                    );
                  })}
                </>
              )}

              {isAiLoading && (
                <div className="flex flex-col items-start">
                  <div className="bg-white text-slate-600 border border-slate-200/80 rounded-2xl rounded-tl-xs shadow-xs px-3.5 py-2.5 text-xs flex items-center space-x-2">
                    <span className="flex space-x-1">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" />
                    </span>
                    <span className="text-[11px] text-slate-500">
                      AI đang xử lý yêu cầu...
                    </span>
                  </div>
                </div>
              )}
            </div>

            <ChatInputArea
              chatMode={chatMode}
              inputMessage={inputMessage}
              isAiLoading={isAiLoading}
              quickPrompts={QUICK_PROMPTS}
              onInputChange={setInputMessage}
              onQuickPrompt={handleQuickPrompt}
              onSubmit={handleSendMessage}
            />
          </>
        )}
      </div>
    </>
  );
}
