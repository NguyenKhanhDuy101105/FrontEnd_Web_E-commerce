import axiosClient from "@/src/lib/axiosClient";

export type ReturnStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "REFUND_PENDING"
  | "REFUNDED"
  | string;

export interface AdminReturnItem {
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

export interface AdminReturnRequest {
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
  items: AdminReturnItem[];
}

export interface GetAdminReturnsParams {
  status?: ReturnStatus;
  page?: number;
  size?: number;
}

export interface ReviewReturnPayload {
  note: string;
}

export interface ReceiveReturnItemPayload {
  returnItemId: string;
  receivedQuantity: number;
  sellableQuantity: number;
}

export interface ReceiveReturnPayload {
  note: string;
  items: ReceiveReturnItemPayload[];
}

export interface CompleteReturnRefundPayload {
  refundReference: string;
}

export interface SpringPageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

export const adminReturnService = {
  /**
   * GET: /api/admin/returns
   * Lấy danh sách yêu cầu trả hàng (có thể lọc theo trạng thái và phân trang)
   */
  getReturns: async (
    params: GetAdminReturnsParams = { page: 0, size: 20 },
  ): Promise<ApiResponse<SpringPageResponse<AdminReturnRequest>>> => {
    const response = await axiosClient.get<
      ApiResponse<SpringPageResponse<AdminReturnRequest>>
    >("/api/admin/returns", {
      params: {
        ...(params.status ? { status: params.status } : {}),
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return response.data;
  },

  /**
   * GET: /api/admin/returns/{returnId}
   * Lấy thông tin chi tiết một yêu cầu trả hàng
   */
  getReturnById: async (
    returnId: string,
  ): Promise<ApiResponse<AdminReturnRequest>> => {
    const response = await axiosClient.get<ApiResponse<AdminReturnRequest>>(
      `/api/admin/returns/${returnId}`,
    );
    return response.data;
  },

  /**
   * PATCH: /api/admin/returns/{returnId}/approve
   * Duyệt yêu cầu trả hàng của khách
   */
  approveReturn: async (
    returnId: string,
    payload: ReviewReturnPayload,
  ): Promise<ApiResponse<AdminReturnRequest>> => {
    const response = await axiosClient.patch<ApiResponse<AdminReturnRequest>>(
      `/api/admin/returns/${returnId}/approve`,
      payload,
    );
    return response.data;
  },

  /**
   * PATCH: /api/admin/returns/{returnId}/reject
   * Từ chối yêu cầu trả hàng của khách
   */
  rejectReturn: async (
    returnId: string,
    payload: ReviewReturnPayload,
  ): Promise<ApiResponse<AdminReturnRequest>> => {
    const response = await axiosClient.patch<ApiResponse<AdminReturnRequest>>(
      `/api/admin/returns/${returnId}/reject`,
      payload,
    );
    return response.data;
  },

  /**
   * PATCH: /api/admin/returns/{returnId}/receive
   * Xác nhận đã nhận lại hàng hoàn từ khách và phân loại số lượng có thể bán lại (nhập kho)
   */
  receiveReturn: async (
    returnId: string,
    payload: ReceiveReturnPayload,
  ): Promise<ApiResponse<AdminReturnRequest>> => {
    const response = await axiosClient.patch<ApiResponse<AdminReturnRequest>>(
      `/api/admin/returns/${returnId}/receive`,
      payload,
    );
    return response.data;
  },

  /**
   * PATCH: /api/admin/returns/{returnId}/complete-refund
   * Xác nhận hoàn tất hoàn tiền cho đơn trả hàng
   */
  completeReturnRefund: async (
    returnId: string,
    payload: CompleteReturnRefundPayload,
  ): Promise<ApiResponse<AdminReturnRequest>> => {
    const response = await axiosClient.patch<ApiResponse<AdminReturnRequest>>(
      `/api/admin/returns/${returnId}/complete-refund`,
      payload,
    );
    return response.data;
  },
};

export default adminReturnService;
