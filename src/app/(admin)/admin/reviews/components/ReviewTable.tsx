"use client";

import React from "react";
import { StarIcon, MagnifyingGlassIcon } from "@heroicons/react/24/solid";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import {
  AdminReviewItem,
  ReviewType,
} from "@/src/services/admin/adminReviewService";

interface ReviewTableProps {
  reviews: AdminReviewItem[];
  loading: boolean;
  keyword: string;
  type: ReviewType;
  rating: string;
  page: number;
  pageSize?: number;
  totalPages: number;
  totalElements: number;
  onKeywordChange: (val: string) => void;
  onTypeChange: (val: ReviewType) => void;
  onRatingChange: (val: string) => void;
  onPageChange: (newPage: number) => void;
}

const formatShortOrderCode = (code?: string) => {
  if (!code) return "";
  if (code.length <= 12) return `#${code}`;
  return `#${code.slice(0, 6)}...${code.slice(-4)}`;
};

export default function ReviewTable({
  reviews,
  loading,
  keyword,
  type,
  rating,
  page,
  pageSize = 7,
  totalPages,
  totalElements,
  onKeywordChange,
  onTypeChange,
  onRatingChange,
  onPageChange,
}: ReviewTableProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const startItem = totalElements === 0 ? 0 : page * pageSize + 1;
  const endItem =
    totalElements === 0
      ? 0
      : Math.min(page * pageSize + reviews.length, totalElements);

  const renderStars = (score: number) => {
    return (
      <div className="flex items-center gap-0.5 text-amber-400 shrink-0">
        {[1, 2, 3, 4, 5].map((star) => (
          <StarIcon
            key={star}
            className={`w-3.5 h-3.5 ${
              star <= score ? "text-amber-400" : "text-slate-200"
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-4 sm:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 mt-1">
            Tổng số:{" "}
            <span className="font-bold text-slate-700">{totalElements}</span>{" "}
            đánh giá
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <MagnifyingGlassIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo nội dung, tên khách hàng..."
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-600"
          />
        </div>

        <select
          value={type}
          onChange={(e) => onTypeChange(e.target.value as ReviewType)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
        >
          <option value="ALL">Tất cả loại đánh giá</option>
          <option value="ORDER">Đánh giá đơn hàng</option>
          <option value="PRODUCT">Đánh giá sản phẩm</option>
        </select>

        <select
          value={rating}
          onChange={(e) => onRatingChange(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
        >
          <option value="">Tất cả số sao</option>
          <option value="5">5 sao</option>
          <option value="4">4 sao</option>
          <option value="3">3 sao</option>
          <option value="2">2 sao</option>
          <option value="1">1 sao</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200/80">
        <table className="w-full min-w-max text-left text-xs text-slate-600 border-collapse">
          <thead className="bg-slate-50/90 text-slate-700 font-bold border-b border-slate-200/80 uppercase text-[11px] tracking-wider">
            <tr>
              <th className="py-3.5 px-4 whitespace-nowrap">Khách hàng</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Chi nhánh</th>
              <th className="py-3.5 px-4 whitespace-nowrap text-center">
                Loại
              </th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap">
                Đánh giá
              </th>
              <th className="py-3.5 px-4 min-w-60">Nội dung nhận xét</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Hình ảnh</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">
                Ngày gửi
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="p-8 text-center text-slate-400 animate-pulse"
                >
                  Đang tải danh sách đánh giá...
                </td>
              </tr>
            ) : reviews.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400">
                  Không tìm thấy đánh giá nào.
                </td>
              </tr>
            ) : (
              reviews.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/70 transition-colors align-middle"
                >
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="font-bold text-slate-900 block">
                      {item.customerName || "Khách hàng"}
                    </span>
                    {item.orderCode && (
                      <span
                        className="text-[11px] text-slate-400 font-mono block mt-0.5"
                        title={`#${item.orderCode}`}
                      >
                        Đơn: {formatShortOrderCode(item.orderCode)}
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 font-medium text-slate-700 whitespace-nowrap">
                    {item.branchName || "Chi nhánh"}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap text-center">
                    <span
                      className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${
                        item.reviewType === "PRODUCT"
                          ? "bg-purple-50 text-purple-700 border border-purple-200/70"
                          : "bg-blue-50 text-blue-700 border border-blue-200/70"
                      }`}
                    >
                      {item.reviewType === "PRODUCT" ? "Sản phẩm" : "Đơn hàng"}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex flex-col items-center gap-0.5">
                      {renderStars(item.rating || item.serviceRating || 5)}
                      <span className="text-[10px] text-slate-500 font-semibold whitespace-nowrap">
                        {item.rating
                          ? `${item.rating}/5`
                          : `DV: ${item.serviceRating}★ | GH: ${item.deliveryRating}★`}
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 max-w-xs">
                    {item.targetName && (
                      <p
                        className="font-semibold text-slate-800 text-[11px] truncate"
                        title={item.targetName}
                      >
                        {item.targetName}
                      </p>
                    )}
                    <p
                      className="text-slate-600 line-clamp-2 mt-0.5 leading-relaxed"
                      title={item.comment}
                    >
                      {item.comment || "Không có nội dung nhận xét."}
                    </p>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {item.images && item.images.length > 0 ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.images.slice(0, 3).map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt="review"
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ))}
                        {item.images.length > 3 && (
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            +{item.images.length - 3}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400 text-[11px]">
                        Không có
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {item.createdAt
                      ? new Date(item.createdAt).toLocaleDateString("vi-VN")
                      : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && totalElements > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <p>
            Hiển thị{" "}
            <strong className="font-bold text-slate-900">
              {startItem} - {endItem}
            </strong>{" "}
            trên tổng số{" "}
            <strong className="font-bold text-slate-900">
              {totalElements}
            </strong>{" "}
            đánh giá
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeftIcon className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>

            <span className="px-2.5 font-bold text-slate-800 select-none">
              {page + 1}/{safeTotalPages}
            </span>

            <button
              type="button"
              disabled={page >= safeTotalPages - 1}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Sau</span>
              <ChevronRightIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
