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
    <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-200/80 shadow-2xs space-y-4 sm:space-y-5 overflow-hidden">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Top Mặt hàng Bán chạy
            </h3>
            <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full tabular-nums shrink-0">
              {totalElements} SKU
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto md:flex-wrap pb-1 md:pb-0 text-xs sm:text-sm scrollbar-none">
          <button
            type="button"
            onClick={() => onCategoryChange("")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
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
              className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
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

      <div className="md:hidden space-y-3">
        {loading && products.length === 0 ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 rounded-xl bg-slate-100 animate-pulse"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
            Không có sản phẩm nào phù hợp với bộ lọc.
          </div>
        ) : (
          products.map((item) => {
            const isLowStock =
              item.stockLevel === "LOW" ||
              item.stockLevel === "CRITICAL" ||
              item.salesStatus === "LOW_STOCK";

            return (
              <div
                key={item.productId || item.sku}
                className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-3"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-11 h-11 bg-white rounded-lg overflow-hidden shrink-0 border border-slate-200">
                      <Image
                        src={item.imageUrl || "/images/Banner1.jpeg"}
                        alt={item.productName}
                        fill
                        sizes="44px"
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                        {item.productName}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="text-[11px] text-slate-500">
                          {item.sku}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-[11px] font-semibold text-slate-700 bg-slate-200/70 px-1.5 py-0.5 rounded">
                          {item.categoryName}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isLowStock ? (
                    <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200/70 text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      {item.salesStatusLabel || "Sắp hết tồn"}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {item.salesStatusLabel || "Bán chạy"}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-200/70 text-xs tabular-nums">
                  <div>
                    <span className="text-[11px] text-slate-500 block">
                      Đã bán
                    </span>
                    <span className="font-bold text-slate-900">
                      {(item.soldQuantity || 0).toLocaleString("vi-VN")}{" "}
                      <span className="font-normal text-slate-500">
                        {item.soldUnit || item.unit}
                      </span>
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">
                      Doanh thu
                    </span>
                    <span className="font-bold text-slate-900 block">
                      {(item.revenue || 0).toLocaleString("vi-VN")}đ
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      {item.gmvContributionPercent ?? 0}% GMV
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-500 block">
                      Tồn kho
                    </span>
                    <span className="font-bold text-slate-800 block">
                      {(item.totalStock || 0).toLocaleString("vi-VN")}{" "}
                      {item.unit}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {item.stockLevelLabel || item.stockLevel}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  {isLowStock ? (
                    <button
                      type="button"
                      onClick={() => router.push("/admin/inventory")}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-3 py-2 rounded-lg shadow-2xs transition cursor-pointer"
                    >
                      <span>Nhập kho ngay</span>
                      <ArrowUpRightIcon className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        router.push(`/admin/products/${item.productId}`)
                      }
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      <span>Chi tiết sản phẩm</span>
                      <ArrowUpRightIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs lg:text-sm text-slate-700">
          <thead className="border-y border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
            <tr>
              <th className="py-3.5 px-3 sticky left-0 bg-slate-50 z-10 min-w-52">
                Sản phẩm
              </th>
              <th className="py-3.5 px-3 whitespace-nowrap">Danh mục</th>
              <th className="py-3.5 px-3 text-right whitespace-nowrap">
                Đã bán
              </th>
              <th className="py-3.5 px-3 text-right whitespace-nowrap">
                Doanh thu
              </th>
              <th className="py-3.5 px-3 text-right whitespace-nowrap">
                Tồn kho
              </th>
              <th className="py-3.5 px-3 text-center whitespace-nowrap">
                Trạng thái
              </th>
              <th className="py-3.5 px-3 text-right whitespace-nowrap">
                Thao tác
              </th>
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
                    className="group hover:bg-slate-50/80 transition"
                  >
                    <td className="py-3.5 px-3 sticky left-0 bg-white group-hover:bg-slate-50 transition z-10">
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
                          <p className="font-bold text-slate-900 leading-snug truncate max-w-44 lg:max-w-60 xl:max-w-72">
                            {item.productName}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 whitespace-nowrap">
                            {item.sku} • {item.unit}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="inline-block text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                        {item.categoryName}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                      <p className="font-bold text-slate-900">
                        {(item.soldQuantity || 0).toLocaleString("vi-VN")}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.soldUnit || item.unit}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                      <p className="font-bold text-slate-900">
                        {(item.revenue || 0).toLocaleString("vi-VN")} đ
                      </p>
                      <p className="text-xs text-emerald-700 font-semibold">
                        {item.gmvContributionPercent ?? 0}% GMV
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                      <p className="font-bold text-slate-800">
                        {(item.totalStock || 0).toLocaleString("vi-VN")}{" "}
                        {item.unit}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.stockLevelLabel || item.stockLevel}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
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

                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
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
