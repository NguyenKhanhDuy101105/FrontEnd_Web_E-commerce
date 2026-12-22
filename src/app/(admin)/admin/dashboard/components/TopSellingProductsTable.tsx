"use client";

import React from "react";
import Image from "next/image";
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
    <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200/80 shadow-2xs space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Top Mặt hàng Bán chạy
            </h3>
            <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full tabular-nums">
              {totalElements} SKU
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Sản lượng thực tế ghi nhận qua quầy POS và đơn đặt hàng trực tuyến.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
          <button
            type="button"
            onClick={() => onCategoryChange("")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              selectedCategoryId === ""
                ? "bg-emerald-700 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
            }`}
          >
            Tất cả
          </button>
          {categories.map((cat) => (
            <button
              key={cat.categoryId}
              type="button"
              onClick={() => onCategoryChange(cat.categoryId)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                selectedCategoryId === cat.categoryId
                  ? "bg-emerald-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
              }`}
            >
              {cat.categoryName}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm text-slate-700 min-w-190">
          <thead className="border-y border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
            <tr>
              <th className="py-3.5 px-3">Sản phẩm</th>
              <th className="py-3.5 px-3">Danh mục</th>
              <th className="py-3.5 px-3 text-right">Đã bán</th>
              <th className="py-3.5 px-3 text-right">Doanh thu</th>
              <th className="py-3.5 px-3 text-right">Tồn kho</th>
              <th className="py-3.5 px-3 text-center">Trạng thái</th>
              <th className="py-3.5 px-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && products.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500">
                  Đang tải dữ liệu sản phẩm...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500">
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
                    className="hover:bg-slate-50/80 transition"
                  >
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 bg-slate-50 rounded-lg overflow-hidden shrink-0 border border-slate-200">
                          <Image
                            src={item.imageUrl || "/images/Banner1.jpeg"}
                            alt={item.productName}
                            fill
                            sizes="40px"
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 leading-snug truncate max-w-65">
                            {item.productName}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {item.sku} • {item.unit}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <span className="inline-block text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                        {item.categoryName}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 text-right tabular-nums">
                      <p className="font-bold text-slate-900">
                        {(item.soldQuantity || 0).toLocaleString("vi-VN")}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.soldUnit || item.unit}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-right tabular-nums">
                      <p className="font-bold text-slate-900">
                        {(item.revenue || 0).toLocaleString("vi-VN")} đ
                      </p>
                      <p className="text-xs text-emerald-700 font-semibold">
                        {item.gmvContributionPercent ?? 0}% GMV
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-right tabular-nums">
                      <p className="font-bold text-slate-800">
                        {(item.totalStock || 0).toLocaleString("vi-VN")}{" "}
                        {item.unit}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.stockLevelLabel || item.stockLevel}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      {isLowStock ? (
                        <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 border border-rose-200/70 text-xs font-bold px-2.5 py-1 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          {item.salesStatusLabel || "Sắp hết tồn"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-bold px-2.5 py-1 rounded-full">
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
                          className="inline-flex items-center gap-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-3 py-1.5 rounded-lg shadow-2xs transition cursor-pointer"
                        >
                          <span>Nhập kho</span>
                          <ArrowUpRightIcon className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/admin/products/${item.productId}`)
                          }
                          title="Xem chi tiết sản phẩm"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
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
