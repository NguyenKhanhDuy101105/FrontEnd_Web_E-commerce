import axiosClient from "@/src/lib/axiosClient";

export interface RecipeIngredientSuggestion {
  productId: string;
  name?: string;
  productName?: string;
  imageUrl?: string;
  basePrice?: number;
  price?: number;
  unit?: string;
  quantity: number;
  required?: boolean;
  isRequired?: boolean;
  activeProduct?: boolean;
  group?: string;
  note?: string | null;
}

export interface RecipeSuggestionItem {
  recipeId: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  reason: string;
  ingredients: RecipeIngredientSuggestion[];
}

export interface RecipeSuggestionsData {
  query: string;
  suggestions: RecipeSuggestionItem[];
}

export interface RecipeSuggestionsRequest {
  query: string;
}

export interface ChatContextPayload {
  currentCartTotal?: number;
  categoryId?: string;
}

export interface SendChatMessageRequest {
  mode?: "AI" | "HUMAN" | string;
  sessionId?: string;
  message: string;
  branchId?: string;
  context?: ChatContextPayload;
  attachments?: Record<string, unknown>[];
}

export interface ChatSuggestedProduct {
  id: string;
  sku: string;
  name: string;
  basePrice: number;
  displayPrice: number;
  imageUrl: string;
  unit: string;
  availableQuantity: number;
  inStock: boolean;
  badgeText?: string | null;
}

export interface ChatComparisonTable {
  headers: string[];
  rows: string[][];
}

export interface ChatSuggestedVoucher {
  id: string;
  code: string;
  title: string;
  discountType: "PERCENT" | "FIXED" | string;
  discountValue: number;
  maxDiscountAmount: number;
  minOrderAmount: number;
  endDate: string;
  canApply: boolean;
  amountToMinOrder: number;
  applicableCategoryIds: string[];
}

export interface ChatSuggestedOrder {
  orderId: string;
  orderCode: string;
  status: string;
  statusLabel: string;
  totalAmount: number;
  itemCount: number;
  estimatedDelivery?: string | null;
  createdAt: string;
}

export interface SendChatMessageData {
  messageId: string;
  sessionId: string;
  mode: "AI" | "HUMAN" | string;
  sender: string;
  senderName: string;
  replyText: string;
  type:
    | "PRODUCT_LIST"
    | "RECIPE_LIST"
    | "PRODUCT_COMPARISON"
    | "VOUCHER_LIST"
    | "ORDER_STATUS"
    | "BRANCH_POLICY"
    | "TEXT"
    | string;
  suggestedProducts: ChatSuggestedProduct[];
  suggestedRecipes?: RecipeSuggestionItem[];
  comparisonTable?: ChatComparisonTable | null;
  suggestedVouchers: ChatSuggestedVoucher[];
  suggestedOrders?: ChatSuggestedOrder[];
  quickReplies: string[];
  timestamp: string;
}

export interface ChatSessionItem {
  sessionId: string;
  branchId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

export const aiService = {
  testAi: async (q: string): Promise<string> => {
    const response = await axiosClient.get<string>("/api/test-ai", {
      params: { q },
    });
    return response.data;
  },

  suggestRecipes: async (
    payload: RecipeSuggestionsRequest,
  ): Promise<ApiResponse<RecipeSuggestionsData>> => {
    const response = await axiosClient.post<ApiResponse<RecipeSuggestionsData>>(
      "/api/v1/ai/recipes/suggestions",
      payload,
    );
    return response.data;
  },

  sendMessage: async (
    payload: SendChatMessageRequest,
  ): Promise<ApiResponse<SendChatMessageData>> => {
    const resolvedSessionId =
      payload.sessionId ||
      (typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `session_${Date.now()}`);

    const cleanPayload: Record<string, unknown> = {
      mode: payload.mode || "AI",
      sessionId: resolvedSessionId,
      branchId: payload.branchId || "",
      message: payload.message,
    };

    if (payload.context) {
      cleanPayload.context = payload.context;
    }

    if (payload.attachments && payload.attachments.length > 0) {
      cleanPayload.attachments = payload.attachments;
    }

    const response = await axiosClient.post<ApiResponse<SendChatMessageData>>(
      "/api/chat/send-message",
      cleanPayload,
    );
    return response.data;
  },

  getSessions: async (): Promise<ApiResponse<ChatSessionItem[]>> => {
    const response =
      await axiosClient.get<ApiResponse<ChatSessionItem[]>>(
        "/api/chat/sessions",
      );
    return response.data;
  },

  getSessionMessages: async (
    sessionId: string,
  ): Promise<ApiResponse<SendChatMessageData[]>> => {
    const response = await axiosClient.get<ApiResponse<SendChatMessageData[]>>(
      `/api/chat/sessions/${sessionId}/messages`,
    );
    return response.data;
  },
};
