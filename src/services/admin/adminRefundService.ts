import axiosClient from "@/src/lib/axiosClient";

export type RefundPaymentStatus =
  | "UNPAID"
  | "PAID"
  | "REFUND_PENDING"
  | "REFUND_REQUIRED"
  | "REFUNDED"
  | string;

export interface AdminRefundItem {
  orderId: string;
  orderCode: string;
  customerFullName: string;
  amount: number;
  paymentStatus: RefundPaymentStatus;
  cancelReason: string;
  cancelledAt: string;
  refundRequired: boolean;
  refundReference: string | null;
  refundedAt: string | null;
  refundedBy: string | null;
}

export interface GetAdminRefundsParams {
  page?: number;
  size?: number;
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

export interface CompleteRefundPayload {
  refundReference: string;
}

export const adminRefundService = {
  getRefunds: async (
    params: GetAdminRefundsParams = { page: 0, size: 20 },
  ): Promise<ApiResponse<SpringPageResponse<AdminRefundItem>>> => {
    const response = await axiosClient.get("/api/admin/refunds", {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return response.data;
  },

  completeRefund: async (
    orderId: string,
    payload: CompleteRefundPayload,
  ): Promise<ApiResponse<AdminRefundItem>> => {
    const response = await axiosClient.patch(
      `/api/admin/refunds/${orderId}/complete`,
      payload,
    );
    return response.data;
  },
};

export default adminRefundService;
