import axiosClient from "@/src/lib/axiosClient";

export interface CancelledOrderDetail {
  orderId: string;
  orderCode: string;
  paymentMethod: "COD" | "VNPAY" | string;
  totalAmount: number;
  reason: string;
  cancelledAt: string;
}

export interface FlaggedCustomer {
  customerId: string;
  customerName: string;
  customerPhone: string;
  cancellationCount: number;
  codCancellationCount: number;
  cancellations: CancelledOrderDetail[];
}

export interface FlaggedCustomersPage {
  content: FlaggedCustomer[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CancellationMonitorData {
  month: string;
  warningThreshold: number;
  flaggedCustomers: FlaggedCustomersPage;
}

export interface CancellationMonitorResponse {
  status: string;
  message: string;
  data: CancellationMonitorData;
}

export interface CancellationMonitorParams {
  month?: string;
  page?: number;
  size?: number;
}

const adminCancellationMonitorService = {
  getCancellationMonitor: async (
    params?: CancellationMonitorParams,
  ): Promise<CancellationMonitorResponse> => {
    const response = await axiosClient.get<CancellationMonitorResponse>(
      "/api/admin/orders/cancellation-monitor",
      {
        params: {
          ...(params?.month ? { month: params.month } : {}),
          page: params?.page ?? 0,
          size: params?.size ?? 20,
        },
      },
    );
    return response.data;
  },
};

export default adminCancellationMonitorService;
