import axiosInstance from "@/src/lib/axiosClient";

export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

export interface DashboardStatsData {
  totalBranches: number;
  gmv: number;
  gmvGrowthPercent: number;
  targetGmv: number;
  targetAchievementPercent: number;
  totalOrders: number;
  orderGrowthPercent: number;
  onTimeFulfillmentRate: number;
  aov: number;
  aovGrowthPercent: number;
  aovDiffAmount: number;
  activeUsers: number;
  retentionRate: number;
  vipMembers: number;
}

export type RevenueGranularity = "DAY" | "WEEK" | "MONTH" | string;

export interface RevenueChartParams {
  granularity?: RevenueGranularity;
  fromDate?: string;
  toDate?: string;
  branchId?: string;
}

export interface RevenueChartSummary {
  averageOrderRating: number;
  averageProductRating: number;
  totalOrderReviews: number;
  totalProductReviews: number;
}

export interface RevenueChartPoint {
  date: string;
  dayOfWeekLabel: string;
  actualRevenue: number;
  targetRevenue: number;
  orderCount: number;
  orderGrowthPercent: number;
}

export interface RevenueChartData {
  fromDate: string;
  toDate: string;
  summary: RevenueChartSummary;
  series: RevenueChartPoint[];
}

export interface CategoryRevenueParams {
  limit?: number;
  month?: string;
  branchId?: string;
}

export interface CategoryRevenueItem {
  categoryId: string;
  categoryName: string;
  amount: number;
  percentage: number;
}

export interface CategoryRevenueData {
  periodLabel: string;
  totalCategories: number;
  categories: CategoryRevenueItem[];
}

export interface TopBranchesParams {
  limit?: number;
  month?: string;
  branchId?: string;
}

export interface TopBranchItem {
  rank: number;
  branchId: string;
  branchName: string;
  addressShort: string;
  revenue: number;
  kpiPercent: number;
  momGrowthPercent: number;
}

export interface TopBranchesData {
  totalBranches: number;
  items: TopBranchItem[];
}

export interface TopProductsParams {
  categoryId?: string;
  page?: number;
  size?: number;
  month?: string;
  branchId?: string;
}

export interface TopProductItem {
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  imageUrl: string;
  categoryId: string;
  categoryName: string;
  soldQuantity: number;
  soldUnit: string;
  revenue: number;
  gmvContributionPercent: number;
  totalStock: number;
  stockLevel: string;
  stockLevelLabel: string;
  salesStatus: string;
  salesStatusLabel: string;
}

export interface TopProductsPageData {
  content: TopProductItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface DashboardExportParams {
  format?: "XLSX" | "CSV" | "PDF" | string;
  reportType?: "SUMMARY" | string;
  period?: "MONTH" | "WEEK" | "DAY" | "YEAR" | string;
  month?: string;
  branchId?: string;
}

const adminDashboardService = {
  getStats: async (): Promise<ApiResponse<DashboardStatsData>> => {
    const response = await axiosInstance.get<ApiResponse<DashboardStatsData>>(
      "/api/admin/dashboard/stats",
    );
    return response.data;
  },

  getRevenueChart: async (
    params?: RevenueChartParams,
  ): Promise<ApiResponse<RevenueChartData>> => {
    const response = await axiosInstance.get<ApiResponse<RevenueChartData>>(
      "/api/admin/dashboard/revenue-chart",
      {
        params: {
          granularity: params?.granularity ?? "DAY",
          ...(params?.fromDate ? { fromDate: params.fromDate } : {}),
          ...(params?.toDate ? { toDate: params.toDate } : {}),
          ...(params?.branchId ? { branchId: params.branchId } : {}),
        },
      },
    );
    return response.data;
  },

  getCategoryRevenue: async (
    params?: CategoryRevenueParams,
  ): Promise<ApiResponse<CategoryRevenueData>> => {
    const response = await axiosInstance.get<ApiResponse<CategoryRevenueData>>(
      "/api/admin/dashboard/category-revenue",
      {
        params: {
          limit: params?.limit ?? 4,
          ...(params?.month ? { month: params.month } : {}),
          ...(params?.branchId ? { branchId: params.branchId } : {}),
        },
      },
    );
    return response.data;
  },

  getTopBranches: async (
    params?: TopBranchesParams,
  ): Promise<ApiResponse<TopBranchesData>> => {
    const response = await axiosInstance.get<ApiResponse<TopBranchesData>>(
      "/api/admin/dashboard/top-branches",
      {
        params: {
          limit: params?.limit ?? 5,
          ...(params?.month ? { month: params.month } : {}),
          ...(params?.branchId ? { branchId: params.branchId } : {}),
        },
      },
    );
    return response.data;
  },

  getTopProducts: async (
    params?: TopProductsParams,
  ): Promise<ApiResponse<TopProductsPageData>> => {
    const response = await axiosInstance.get<ApiResponse<TopProductsPageData>>(
      "/api/admin/dashboard/top-products",
      {
        params: {
          ...(params?.categoryId ? { categoryId: params.categoryId } : {}),
          page: params?.page ?? 0,
          size: params?.size ?? 5,
          ...(params?.month ? { month: params.month } : {}),
          ...(params?.branchId ? { branchId: params.branchId } : {}),
        },
      },
    );
    return response.data;
  },

  exportReport: async (params?: DashboardExportParams): Promise<Blob> => {
    const response = await axiosInstance.get<Blob>(
      "/api/admin/dashboard/export",
      {
        params: {
          format: params?.format ?? "XLSX",
          reportType: params?.reportType ?? "SUMMARY",
          period: params?.period ?? "MONTH",
          ...(params?.month ? { month: params.month } : {}),
          ...(params?.branchId ? { branchId: params.branchId } : {}),
        },
        responseType: "blob",
      },
    );
    return response.data;
  },
};

export default adminDashboardService;
