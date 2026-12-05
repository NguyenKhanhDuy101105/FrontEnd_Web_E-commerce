"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import AdminPagination from "@/src/components/common/AdminPagination";
import {
  CategoryRevenueItem,
  TopProductsPageData,
} from "@/src/services/admin/adminDashboardService";

interface TopSellingProductsTableProps {
  data: TopProductsPageData | null;
  categories: CategoryRevenueItem[];
  selectedCategoryId: string;
  loading: boolean;
  currentPage: number;
  pageSize: number;
  onCategoryChange: (categoryId: string) => void;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newSize: number) => void;
}

export default function TopSellingProductsTable({
  data,
  categories,
  selectedCategoryId,
  loading,
  currentPage,
  pageSize,
  onCategoryChange,
  onPageChange,
  onPageSizeChange,
}: TopSellingProductsTableProps) {
  const router = useRouter();

  const products = data?.content || [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/70 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold text-slate-900">
              Top Mặt hàng Bán chạy
            </h3>
            <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full tabular-nums">
              {totalElements} SKU
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Sản lượng thực tế ghi nhận qua quầy POS và đơn đặt hàng trực tuyến.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => onCategoryChange("")}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              selectedCategoryId === ""
                ? "bg-slate-900 text-white font-medium"
                : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            Tất cả
          </button>
          {categories.map((cat) => (
            <button
              key={cat.categoryId}
              type="button"
              onClick={() => onCategoryChange(cat.categoryId)}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                selectedCategoryId === cat.categoryId
                  ? "bg-slate-900 text-white font-medium"
                  : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {cat.categoryName}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600 min-w-190">
          <thead className="border-y border-slate-200/80 bg-slate-50/60 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <tr>
              <th className="py-3 px-3">Sản phẩm</th>
              <th className="py-3 px-3">Danh mục</th>
              <th className="py-3 px-3 text-right">Đã bán</th>
              <th className="py-3 px-3 text-right">Doanh thu</th>
              <th className="py-3 px-3 text-right">Tồn kho</th>
              <th className="py-3 px-3 text-center">Trạng thái</th>
              <th className="py-3 px-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && products.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  Đang tải dữ liệu sản phẩm...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  Không có sản phẩm nào phù hợp với bộ lọc.
                </td>
              </tr>
            ) : (
              products.map((item) => {
                const isLowStock =
                  item.stockLevel === "LOW" ||
                  item.stockLevel === "CRITICAL" ||
                  item.salesStatus === "LOW_STOCK";

                return (
                  <tr
                    key={item.productId || item.sku}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-50 rounded-xl overflow-hidden shrink-0 border border-slate-200/70">
                          <img
                            src={item.imageUrl || "/images/Banner1.jpeg"}
                            alt={item.productName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 leading-snug truncate max-w-65">
                            {item.productName}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {item.sku} • {item.unit}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <span className="inline-block text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md">
                        {item.categoryName}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 text-right tabular-nums">
                      <p className="font-semibold text-slate-900">
                        {(item.soldQuantity || 0).toLocaleString("vi-VN")}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {item.soldUnit || item.unit}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-right tabular-nums">
                      <p className="font-semibold text-slate-900">
                        {(item.revenue || 0).toLocaleString("vi-VN")} đ
                      </p>
                      <p className="text-[11px] text-emerald-600 font-medium">
                        {item.gmvContributionPercent ?? 0}% GMV
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-right tabular-nums">
                      <p className="font-medium text-slate-800">
                        {(item.totalStock || 0).toLocaleString("vi-VN")}{" "}
                        {item.unit}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {item.stockLevelLabel || item.stockLevel}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      {isLowStock ? (
                        <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 border border-rose-200/60 text-[11px] font-medium px-2.5 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          {item.salesStatusLabel || "Sắp hết tồn"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[11px] font-medium px-2.5 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {item.salesStatusLabel || "Bán chạy"}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 text-right">
                      {isLowStock ? (
                        <button
                          type="button"
                          onClick={() => router.push("/admin/inventory")}
                          className="inline-flex items-center gap-1 bg-slate-900 text-white font-medium text-[11px] px-2.5 py-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <span>Nhập kho</span>
                          <ArrowUpRightIcon className="w-3 h-3" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/admin/products/${item.productId}`)
                          }
                          title="Xem chi tiết sản phẩm"
                          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <ArrowUpRightIcon className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="pt-2">
        <AdminPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          pageSizeOptions={[5, 10, 20, 50]}
        />
      </div>
    </div>
  );
}
