import axiosClient from "@/src/lib/axiosClient";

export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

export interface CreateVnpayPaymentRequest {
  orderId: string;
}

export interface VnpayPaymentInitData {
  paymentUrl: string;
  txnRef: string;
  amount: number;
  expiresAt: string;
}

export interface VnpayReturnData {
  validSignature: boolean;
  succeeded: boolean;
  responseCode: string;
  txnRef: string;
}

export type VnpayCallbackParams = Record<string, string>;

export const vnpayService = {
  createPayment: async (
    payload: CreateVnpayPaymentRequest,
  ): Promise<ApiResponse<VnpayPaymentInitData>> => {
    const response = await axiosClient.post<ApiResponse<VnpayPaymentInitData>>(
      "/api/vnpay",
      payload,
    );
    return response.data;
  },

  handleIpn: async (
    params: VnpayCallbackParams,
  ): Promise<Record<string, string>> => {
    const response = await axiosClient.post<Record<string, string>>(
      "/api/vnpay/ipn",
      null,
      { params },
    );
    return response.data;
  },

  verifyPaymentReturn: async (
    params: VnpayCallbackParams,
  ): Promise<ApiResponse<VnpayReturnData>> => {
    const response = await axiosClient.get<ApiResponse<VnpayReturnData>>(
      "/api/vnpay/return",
      { params },
    );
    return response.data;
  },
};
