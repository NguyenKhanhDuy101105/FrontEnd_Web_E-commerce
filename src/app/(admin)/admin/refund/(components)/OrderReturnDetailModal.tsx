"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  XMarkIcon,
  CubeIcon,
  UserIcon,
  DocumentTextIcon,
  ClockIcon,
  BanknotesIcon,
} from "@heroicons/react/24/outline";
import adminReturnService, {
  AdminReturnRequest,
} from "@/src/services/admin/adminReturnService";
import { getReturnStatusBadge } from "./OrderReturnTable";

interface OrderReturnDetailModalProps {
  isOpen: boolean;
  returnId: string | null;
  initialData: AdminReturnRequest | null;
  onClose: () => void;
  onApprove: (item: AdminReturnRequest) => void;
  onReject: (item: AdminReturnRequest) => void;
  onReceive: (item: AdminReturnRequest) => void;
  onCompleteRefund: (item: AdminReturnRequest) => void;
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return "Chưa cập nhật";
  const d = new Date(iso);
  return `${d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  })} - ${d.toLocaleDateString("vi-VN")}`;
};

export default function OrderReturnDetailModal({
  isOpen,
  returnId,
  initialData,
  onClose,
  onApprove,
  onReject,
  onReceive,
  onCompleteRefund,
}: OrderReturnDetailModalProps) {
  const [detail, setDetail] = useState<AdminReturnRequest | null>(initialData);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    setDetail(initialData);
  }, [initialData]);

  useEffect(() => {
    if (!isOpen || !returnId) return;

    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await adminReturnService.getReturnById(returnId);
        if (res.status === "success" && res.data) {
          setDetail(res.data);
        }
      } catch (error) {
        console.error("Lỗi tải chi tiết phiếu trả hàng:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [isOpen, returnId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !detail) return null;

  const badge = getReturnStatusBadge(detail.status);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-150 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base font-black text-slate-800">
                Chi tiết yêu cầu hoàn hàng
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${badge.className}`}
              >
                {badge.icon}
                {badge.label}
              </span>
              {loading && (
                <span className="text-[11px] text-slate-400">
                  Đang đồng bộ...
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              Mã đơn: #{detail.orderCode} • Mã phiếu: {detail.id.slice(0, 8)}...
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <UserIcon className="w-4 h-4 text-emerald-600" />
                <span>Thông tin khách hàng & Lý do</span>
              </div>
              <p className="text-slate-600">
                Khách hàng:{" "}
                <span className="font-bold text-slate-800">
                  {detail.customerName}
                </span>
              </p>
              <p className="text-slate-600">
                Ngày yêu cầu:{" "}
                <span className="font-semibold text-slate-800">
                  {formatDateTime(detail.createdAt)}
                </span>
              </p>
              <p className="text-slate-600">
                Lý do trả hàng:{" "}
                <span className="font-semibold text-rose-700">
                  {detail.reason}
                </span>
              </p>
              {detail.adminNote && (
                <p className="text-slate-600">
                  Ghi chú xử lý:{" "}
                  <span className="font-semibold text-slate-800">
                    {detail.adminNote}
                  </span>
                </p>
              )}
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <BanknotesIcon className="w-4 h-4 text-emerald-600" />
                <span>Tiến độ xử lý & Hoàn tiền</span>
              </div>
              <p className="text-slate-600">
                Số tiền hoàn:{" "}
                <span className="font-black text-emerald-700 text-sm">
                  {(detail.refundAmount || 0).toLocaleString("vi-VN")}đ
                </span>
              </p>
              <p className="text-slate-600">
                Duyệt phiếu:{" "}
                <span className="font-medium text-slate-800">
                  {formatDateTime(detail.reviewedAt)}
                </span>
              </p>
              <p className="text-slate-600">
                Nhận hàng hoàn:{" "}
                <span className="font-medium text-slate-800">
                  {formatDateTime(detail.receivedAt)}
                </span>
              </p>
              <p className="text-slate-600">
                Hoàn tiền:{" "}
                <span className="font-medium text-slate-800">
                  {formatDateTime(detail.refundedAt)}
                </span>
                {detail.refundReference && (
                  <span className="ml-1.5 font-mono text-[11px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                    {detail.refundReference}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-700">
              <DocumentTextIcon className="w-4 h-4 text-emerald-600" />
              <span>
                Danh sách sản phẩm hoàn trả ({detail.items?.length || 0})
              </span>
            </div>

            <div className="border border-slate-200/80 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold text-slate-500">
                      <th className="py-2.5 px-3">Sản phẩm</th>
                      <th className="py-2.5 px-2.5 text-center">Đã mua</th>
                      <th className="py-2.5 px-2.5 text-center">Yêu cầu</th>
                      <th className="py-2.5 px-2.5 text-center">Đã duyệt</th>
                      <th className="py-2.5 px-2.5 text-center">Thực nhận</th>
                      <th className="py-2.5 px-2.5 text-center">
                        Tái nhập kho
                      </th>
                      <th className="py-2.5 px-3 text-right">Tiền hoàn</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(detail.items || []).map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5 min-w-44">
                            <div className="relative w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                              {item.imageUrl ? (
                                <Image
                                  src={item.imageUrl}
                                  alt={item.productName}
                                  fill
                                  unoptimized
                                  className="object-contain p-0.5"
                                />
                              ) : (
                                <CubeIcon className="w-4 h-4 text-slate-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800 line-clamp-1">
                                {item.productName}
                              </p>
                              <p className="text-[11px] text-slate-400 font-mono">
                                SKU: {item.sku || "—"} • {item.unit || ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 text-center font-medium text-slate-600">
                          {item.purchasedQuantity}
                        </td>
                        <td className="py-2.5 px-2.5 text-center font-bold text-amber-700">
                          {item.requestedQuantity}
                        </td>
                        <td className="py-2.5 px-2.5 text-center font-bold text-blue-700">
                          {item.approvedQuantity}
                        </td>
                        <td className="py-2.5 px-2.5 text-center font-bold text-slate-800">
                          {item.receivedQuantity}
                        </td>
                        <td className="py-2.5 px-2.5 text-center font-bold text-emerald-700">
                          {item.sellableQuantity}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-800 whitespace-nowrap">
                          {(item.refundAmount || 0).toLocaleString("vi-VN")}đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
            <ClockIcon className="w-3.5 h-3.5 shrink-0" />
            <span>
              Người duyệt: {detail.reviewedBy || "—"} • Người hoàn tiền:{" "}
              {detail.refundedBy || "—"}
            </span>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {detail.status === "REQUESTED" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onApprove(detail);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                >
                  Duyệt yêu cầu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReject(detail);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
                >
                  Từ chối
                </button>
              </>
            )}

            {detail.status === "APPROVED" && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReceive(detail);
                }}
                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
              >
                Xác nhận nhận hàng
              </button>
            )}

            {detail.status === "REFUND_PENDING" && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCompleteRefund(detail);
                }}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
              >
                Hoàn tất hoàn tiền
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer transition"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
