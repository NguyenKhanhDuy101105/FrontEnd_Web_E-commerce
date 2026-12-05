import axiosClient from "@/src/lib/axiosClient";

export type ReturnStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "REFUND_PENDING"
  | "REFUNDED"
  | string;

export interface OrderReturnItem {
  id: string;
  orderItemId: string;
  productName: string;
  sku: string;
  imageUrl: string;
  unit: string;
  purchasedQuantity: number;
  requestedQuantity: number;
  approvedQuantity: number;
  receivedQuantity: number;
  sellableQuantity: number;
  refundAmount: number;
}

export interface OrderReturnRequest {
  id: string;
  orderId: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  status: ReturnStatus;
  reason: string;
  adminNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  receivedAt: string | null;
  refundAmount: number;
  refundReference: string | null;
  refundRequestId: string | null;
  refundedBy: string | null;
  refundedAt: string | null;
  createdAt: string;
  items: OrderReturnItem[];
}

export interface CreateReturnItemPayload {
  orderItemId: string;
  quantity: number;
}

export interface CreateReturnRequestPayload {
  reason: string;
  items: CreateReturnItemPayload[];
}

export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

export const orderReturnService = {
  /**
   * GET: /api/orders/{orderId}/returns
   * Lấy danh sách yêu cầu trả hàng của một đơn hàng
   */
  getOrderReturns: async (
    orderId: string,
  ): Promise<ApiResponse<OrderReturnRequest[]>> => {
    const response = await axiosClient.get<ApiResponse<OrderReturnRequest[]>>(
      `/api/orders/${orderId}/returns`,
    );
    return response.data;
  },

  /**
   * POST: /api/orders/{orderId}/returns
   * Tạo yêu cầu trả hàng cho các sản phẩm trong đơn hàng
   */
  createOrderReturn: async (
    orderId: string,
    payload: CreateReturnRequestPayload,
  ): Promise<ApiResponse<OrderReturnRequest>> => {
    const response = await axiosClient.post<ApiResponse<OrderReturnRequest>>(
      `/api/orders/${orderId}/returns`,
      payload,
    );
    return response.data;
  },
};

export default orderReturnService;
