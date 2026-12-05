"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import ReviewTable from "@/src/app/(admin)/admin/reviews/components/ReviewTable";
import {
  adminReviewService,
  AdminReviewItem,
  ReviewType,
} from "@/src/services/admin/adminReviewService";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState("");
  const [type, setType] = useState<ReviewType>("ALL");
  const [rating, setRating] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminReviewService.getAdminReviews({
        keyword: keyword || undefined,
        type: type || "ALL",
        rating: rating ? Number(rating) : undefined,
        page,
        size: 10,
      });

      if (res && res.data) {
        setReviews(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      }
    } catch (error) {
      console.error("Lỗi tải danh sách đánh giá:", error);
    } finally {
      setLoading(false);
    }
  }, [keyword, type, rating, page]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-slate-50 min-h-screen text-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Quản lý đánh giá
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Theo dõi và phản hồi đánh giá từ khách hàng
          </p>
        </div>

        <button
          type="button"
          onClick={fetchReviews}
          disabled={loading}
          title="Làm mới danh sách"
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold shadow-2xs transition cursor-pointer"
        >
          <ArrowPathIcon
            className={`w-4 h-4 text-slate-600 ${
              loading ? "animate-spin" : ""
            }`}
          />
          <span>Làm mới</span>
        </button>
      </div>

      <ReviewTable
        reviews={reviews}
        loading={loading}
        keyword={keyword}
        type={type}
        rating={rating}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onKeywordChange={(val) => {
          setKeyword(val);
          setPage(0);
        }}
        onTypeChange={(val) => {
          setType(val);
          setPage(0);
        }}
        onRatingChange={(val) => {
          setRating(val);
          setPage(0);
        }}
        onPageChange={(newPage) => setPage(newPage)}
      />
    </div>
  );
}
