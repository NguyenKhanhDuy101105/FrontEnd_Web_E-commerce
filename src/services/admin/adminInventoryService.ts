import axiosClient from "@/src/lib/axiosClient";

export interface BranchInventorySummaryItem {
  branchId: string;
  branchName: string;
  branchAddress: string;
  branchPhone: string;
  totalStock: number;
}

export interface InventoryProductItem {
  inventoryId: string;
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  stockQuantity: number;
  updatedAt: string;
}

export interface InventorySubGroupItem {
  subCategoryId: string;
  parentCategoryName: string;
  subCategoryName: string;
  totalProducts: number;
  totalGroupStock: number;
  products: InventoryProductItem[];
}

export interface InventoryCategoryItem {
  categoryId: string;
  categoryName: string;
  totalStock: number;
  subGroups: InventorySubGroupItem[];
}

export interface BranchInventoryByCategoryData {
  branchId: string;
  branchName: string;
  branchAddress: string;
  totalBranchStock: number;
  categories: InventoryCategoryItem[];
}

export interface UpdateInventoryRequest {
  productId: string;
  branchId: string;
  stockQuantity: number;
}

export interface InventoryAdjustmentItem {
  movementId: string;
  branchId: string;
  branchName: string;
  productId: string;
  productSku: string;
  productName: string;
  productUnit: string;
  quantityReduced: number;
  reason: string;
  performedById: string;
  performedByName: string;
  createdAt: string;
}

export interface GetInventoryAdjustmentsParams {
  branchId?: string;
  productId?: string;
  reason?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export interface BranchInventoryItem {
  productId: string;
  sku: string;
  productName: string;
  imageUrl: string;
  unit: string;
  categoryId: string;
  categoryName: string;
  stockQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  updatedAt: string;
}

export interface GetInventoryByBranchParams {
  branchId: string;
  categoryId?: string;
  keyword?: string;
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

export const adminInventoryService = {
  /**
   * GET: /api/admin/branches/inventory/summary
   * Lấy danh sách tổng quan số lượng tồn kho của tất cả chi nhánh
   */
  getInventorySummary: async (): Promise<
    ApiResponse<BranchInventorySummaryItem[]>
  > => {
    const response = await axiosClient.get<
      ApiResponse<BranchInventorySummaryItem[]>
    >("/api/admin/branches/inventory/summary");
    return response.data;
  },

  /**
   * GET: /api/admin/branches/{branchId}/inventory/by-categories
   * Lấy chi tiết hàng tồn kho của một chi nhánh phân cấp theo danh mục sản phẩm
   */
  getBranchInventoryByCategories: async (
    branchId: string,
  ): Promise<ApiResponse<BranchInventoryByCategoryData>> => {
    const response = await axiosClient.get<
      ApiResponse<BranchInventoryByCategoryData>
    >(`/api/admin/branches/${branchId}/inventory/by-categories`);
    return response.data;
  },

  /**
   * GET: /api/admin/inventory/adjustments
   * Lấy lịch sử điều chỉnh / xuất giảm tồn kho (hàng hư hỏng, hết hạn, thất thoát...)
   */
  getInventoryAdjustments: async (
    params: GetInventoryAdjustmentsParams = {},
  ): Promise<ApiResponse<SpringPageResponse<InventoryAdjustmentItem>>> => {
    const response = await axiosClient.get<
      ApiResponse<SpringPageResponse<InventoryAdjustmentItem>>
    >("/api/admin/inventory/adjustments", {
      params: {
        ...params,
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return response.data;
  },

  /**
   * GET: /api/admin/inventory/by-branch
   * Lấy danh sách tồn kho chi tiết của một chi nhánh (tồn thực tế, đang giữ chỗ và khả dụng)
   */
  getInventoryByBranch: async (
    params: GetInventoryByBranchParams,
  ): Promise<ApiResponse<SpringPageResponse<BranchInventoryItem>>> => {
    const response = await axiosClient.get<
      ApiResponse<SpringPageResponse<BranchInventoryItem>>
    >("/api/admin/inventory/by-branch", {
      params: {
        ...params,
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return response.data;
  },
};
