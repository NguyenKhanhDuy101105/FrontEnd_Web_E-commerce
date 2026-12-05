import axiosClient from "@/src/lib/axiosClient";

export interface BranchOpeningHours {
  mon?: string;
  tue?: string;
  wed?: string;
  thu?: string;
  fri?: string;
  sat?: string;
  sun?: string;
  [key: string]: string | undefined;
}

export type BranchStatus = "ACTIVE" | "INACTIVE" | "MAINTENANCE" | string;

export interface Branch {
  id: string;
  accountId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone: string;
  deliveryRadiusKm: number;
  targetRevenue: number;
  isWarehouse: boolean;
  openingHours: BranchOpeningHours;
  status: BranchStatus;
  createdAt: string;
  distanceKm?: number;
  deliverable?: boolean;
}

export interface PaginatedBranchData {
  content: Branch[];
  empty: boolean;
  first: boolean;
  last: boolean;
  number: number;
  numberOfElements: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

export const branchService = {
  /**
   * GET: /api/branches/nearby
   * Lấy danh sách các chi nhánh gần tọa độ vị trí cung cấp
   * @param lat Vĩ độ (Default: 21.0285 - Hà Nội)
   * @param lng Kinh độ (Default: 105.8542 - Hà Nội)
   * @param radiusKm Bán kính tìm kiếm tính theo Km (Default: 20)
   */
  getNearbyBranches: async (
    lat: number = 21.0285,
    lng: number = 105.8542,
    radiusKm: number = 50,
  ): Promise<ApiResponse<Branch[]>> => {
    const response = await axiosClient.get<ApiResponse<Branch[]>>(
      "/api/branches/nearby",
      {
        params: { lat, lng, radiusKm },
      },
    );
    return response.data;
  },

  /**
   * GET: /api/branches
   * Lấy danh sách tất cả các chi nhánh
   */
  getAllBranches: async (params?: {
    page?: number;
    size?: number;
  }): Promise<ApiResponse<PaginatedBranchData>> => {
    const response = await axiosClient.get<ApiResponse<PaginatedBranchData>>(
      "/api/branches",
      {
        params: {
          page: params?.page ?? 0,
          size: params?.size ?? 20,
        },
      },
    );
    return response.data;
  },

  /**
   * GET: /api/branches/{branchId}
   * Lấy chi tiết thông tin 1 chi nhánh theo ID
   */
  getBranchById: async (branchId: string): Promise<ApiResponse<Branch>> => {
    const response = await axiosClient.get<ApiResponse<Branch>>(
      `/api/branches/${branchId}`,
    );
    return response.data;
  },
};
