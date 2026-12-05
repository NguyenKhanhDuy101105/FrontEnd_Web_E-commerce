import axiosClient from "@/src/lib/axiosClient";

export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

export type TopSellingPeriod = "TODAY" | "WEEK" | "MONTH" | string;

export interface TopSellingProductItem {
  productId: string;
  sku: string;
  productName: string;
  imageUrl: string;
  quantitySold: number;
  totalRevenue: number;
}

export interface RevenueTodayData {
  todayRevenue: number;
  yesterdayRevenue: number;
  growthRate: number;
  isIncrease: boolean;
  targetRevenue: number;
  targetAchievementPercentage: number;
}

export interface OrdersTodayData {
  totalOrders: number;
  posOrders: number;
  onlineOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  completionRate: number;
  growthRate: number;
}

export interface HourlyRevenueItem {
  time: string;
  revenue: number;
  orderCount: number;
}

export interface HourlyRevenueData {
  date: string;
  totalRevenue: number;
  peakHour: string;
  hourlyData: HourlyRevenueItem[];
}

export interface TopSellingProductsParams {
  branchId: string;
  limit?: number;
  period?: TopSellingPeriod;
}

export interface HourlyRevenueParams {
  branchId: string;
  date?: string;
}

export const branchDashboardService = {
  getTopSellingProducts: async ({
    branchId,
    limit = 5,
    period = "TODAY",
  }: TopSellingProductsParams): Promise<
    ApiResponse<TopSellingProductItem[]>
  > => {
    const response = await axiosClient.get(
      "/api/v1/branch/dashboard/top-selling-products",
      {
        params: {
          branchId,
          limit,
          period,
        },
      },
    );
    return response.data;
  },

  getRevenueToday: async (
    branchId: string,
  ): Promise<ApiResponse<RevenueTodayData>> => {
    const response = await axiosClient.get(
      "/api/v1/branch/dashboard/revenue-today",
      {
        params: { branchId },
      },
    );
    return response.data;
  },

  getOrdersToday: async (
    branchId: string,
  ): Promise<ApiResponse<OrdersTodayData>> => {
    const response = await axiosClient.get(
      "/api/v1/branch/dashboard/orders-today",
      {
        params: { branchId },
      },
    );
    return response.data;
  },

  getHourlyRevenue: async ({
    branchId,
    date,
  }: HourlyRevenueParams): Promise<ApiResponse<HourlyRevenueData>> => {
    const response = await axiosClient.get(
      "/api/v1/branch/dashboard/hourly-revenue",
      {
        params: {
          branchId,
          ...(date ? { date } : {}),
        },
      },
    );
    return response.data;
  },
};
