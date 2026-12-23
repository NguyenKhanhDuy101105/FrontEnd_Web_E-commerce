"use client";

import React, { useState } from "react";
import {
  XMarkIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArchiveBoxArrowDownIcon,
  BanknotesIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import {
  AdminReturnRequest,
  ReceiveReturnItemPayload,
} from "@/src/services/admin/adminReturnService";
import { showToast } from "@/src/utils/toast";

const MAX_REFERENCE_LENGTH = 100;

/* ===================== 1. MODAL DUYỆT / TỪ CHỐI ===================== */
interface ReviewReturnModalProps {
  isOpen: boolean;
  actionType: "APPROVE" | "REJECT" | null;
  returnRequest: AdminReturnRequest | null;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (returnId: string, note: string) => void;
}

interface ReviewReturnModalBodyProps {
  actionType: "APPROVE" | "REJECT";
  returnRequest: AdminReturnRequest;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (returnId: string, note: string) => void;
}

function ReviewReturnModalBody({
  actionType,
  returnRequest,
  submitting,
  onClose,
  onConfirm,
}: ReviewReturnModalBodyProps) {
  const [note, setNote] = useState("");
  const isApprove = actionType === "APPROVE";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isApprove && !note.trim()) {
      showToast.error("Vui lòng nhập lý do từ chối yêu cầu trả hàng!");
      return;
    }
    onConfirm(
      returnRequest.id,
      note.trim() || (isApprove ? "Đồng ý yêu cầu trả hàng" : ""),
    );
  };

  return (
    <div
      onClick={() => !submitting && onClose()}
      className="fixed inset-0 z-160 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200/80"
      >
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isApprove ? (
              <CheckCircleIcon className="w-5 h-5 text-emerald-600" />
            ) : (
              <XCircleIcon className="w-5 h-5 text-rose-600" />
            )}
            <h3 className="text-sm font-black text-slate-800">
              {isApprove
                ? "Duyệt yêu cầu trả hàng"
                : "Từ chối yêu cầu trả hàng"}
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          <p className="text-slate-600">
            Đơn hàng:{" "}
            <span className="font-mono font-bold text-slate-800">
              #{returnRequest.orderCode}
            </span>{" "}
            — Khách hàng:{" "}
            <span className="font-bold text-slate-800">
              {returnRequest.customerName}
            </span>
          </p>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Ghi chú xử lý{" "}
              {!isApprove && <span className="text-rose-500">*</span>}
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isApprove
                  ? "Nhập hướng dẫn gửi trả hàng hoặc ghi chú cho khách..."
                  : "Nhập lý do từ chối yêu cầu trả hàng..."
              }
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-4 py-2 rounded-lg text-white font-bold cursor-pointer disabled:opacity-50 ${
                isApprove
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-rose-600 hover:bg-rose-700"
              }`}
            >
              {submitting
                ? "Đang xử lý..."
                : isApprove
                  ? "Xác nhận duyệt"
                  : "Xác nhận từ chối"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReviewReturnModal({
  isOpen,
  actionType,
  returnRequest,
  submitting,
  onClose,
  onConfirm,
}: ReviewReturnModalProps) {
  if (!isOpen || !returnRequest || !actionType) return null;

  return (
    <ReviewReturnModalBody
      key={`${returnRequest.id}-${actionType}`}
      actionType={actionType}
      returnRequest={returnRequest}
      submitting={submitting}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

/* ===================== 2. MODAL NHẬN HÀNG & PHÂN LOẠI KHO ===================== */
interface ReceiveReturnModalProps {
  isOpen: boolean;
  returnRequest: AdminReturnRequest | null;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (
    returnId: string,
    payload: { note: string; items: ReceiveReturnItemPayload[] },
  ) => void;
}

interface ReceiveReturnModalBodyProps {
  returnRequest: AdminReturnRequest;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (
    returnId: string,
    payload: { note: string; items: ReceiveReturnItemPayload[] },
  ) => void;
}

function buildInitialItemQuantities(
  items: AdminReturnRequest["items"] = [],
): Record<string, { receivedQuantity: number; sellableQuantity: number }> {
  const initial: Record<
    string,
    { receivedQuantity: number; sellableQuantity: number }
  > = {};
  items.forEach((item) => {
    const defaultQty = item.approvedQuantity || item.requestedQuantity || 0;
    initial[item.id] = {
      receivedQuantity: defaultQty,
      sellableQuantity: defaultQty,
    };
  });
  return initial;
}

function ReceiveReturnModalBody({
  returnRequest,
  submitting,
  onClose,
  onConfirm,
}: ReceiveReturnModalBodyProps) {
  const [note, setNote] = useState("");
  const [itemQuantities, setItemQuantities] = useState<
    Record<string, { receivedQuantity: number; sellableQuantity: number }>
  >(() => buildInitialItemQuantities(returnRequest.items));

  const handleQtyChange = (
    returnItemId: string,
    field: "receivedQuantity" | "sellableQuantity",
    value: number,
    maxAllowed: number,
  ) => {
    const safeVal = Math.max(0, Math.min(value, maxAllowed));
    setItemQuantities((prev) => {
      const current = prev[returnItemId] || {
        receivedQuantity: 0,
        sellableQuantity: 0,
      };
      if (field === "receivedQuantity") {
        return {
          ...prev,
          [returnItemId]: {
            receivedQuantity: safeVal,
            sellableQuantity: Math.min(current.sellableQuantity, safeVal),
          },
        };
      }
      return {
        ...prev,
        [returnItemId]: {
          ...current,
          sellableQuantity: Math.min(safeVal, current.receivedQuantity),
        },
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const itemsPayload: ReceiveReturnItemPayload[] = returnRequest.items.map(
      (item) => ({
        returnItemId: item.id,
        receivedQuantity: itemQuantities[item.id]?.receivedQuantity ?? 0,
        sellableQuantity: itemQuantities[item.id]?.sellableQuantity ?? 0,
      }),
    );

    onConfirm(returnRequest.id, {
      note: note.trim() || "Đã kiểm tra và nhận hàng hoàn",
      items: itemsPayload,
    });
  };

  return (
    <div
      onClick={() => !submitting && onClose()}
      className="fixed inset-0 z-160 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl border border-slate-200/80"
      >
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArchiveBoxArrowDownIcon className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm font-black text-slate-800">
              Xác nhận nhận hàng hoàn & Phân loại nhập kho
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 space-y-4 text-xs max-h-[80vh] overflow-y-auto"
        >
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500">
                  <th className="py-2.5 px-3">Sản phẩm</th>
                  <th className="py-2.5 px-2 text-center">Đã duyệt</th>
                  <th className="py-2.5 px-2 text-center">Thực nhận</th>
                  <th className="py-2.5 px-2 text-center">Tái nhập kho</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returnRequest.items.map((item) => {
                  const maxQty =
                    item.approvedQuantity || item.requestedQuantity;
                  const current = itemQuantities[item.id] || {
                    receivedQuantity: maxQty,
                    sellableQuantity: maxQty,
                  };

                  return (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3">
                        <p className="font-bold text-slate-800 line-clamp-1">
                          {item.productName}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {item.sku}
                        </p>
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-slate-700">
                        {maxQty}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={maxQty}
                          value={current.receivedQuantity}
                          onChange={(e) =>
                            handleQtyChange(
                              item.id,
                              "receivedQuantity",
                              Number(e.target.value),
                              maxQty,
                            )
                          }
                          className="w-16 px-2 py-1 text-center font-bold border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={current.receivedQuantity}
                          value={current.sellableQuantity}
                          onChange={(e) =>
                            handleQtyChange(
                              item.id,
                              "sellableQuantity",
                              Number(e.target.value),
                              current.receivedQuantity,
                            )
                          }
                          className="w-16 px-2 py-1 text-center font-bold text-emerald-700 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Ghi chú tình trạng hàng nhận lại
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Hàng nguyên vẹn, đủ tem mác, nhập lại kho..."
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold cursor-pointer"
            >
              {submitting ? "Đang cập nhật..." : "Xác nhận nhập kho"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReceiveReturnModal({
  isOpen,
  returnRequest,
  submitting,
  onClose,
  onConfirm,
}: ReceiveReturnModalProps) {
  if (!isOpen || !returnRequest) return null;

  return (
    <ReceiveReturnModalBody
      key={returnRequest.id}
      returnRequest={returnRequest}
      submitting={submitting}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

/* ===================== 3. MODAL HOÀN TẤT HOÀN TIỀN ĐƠN TRẢ ===================== */
interface CompleteReturnRefundModalProps {
  isOpen: boolean;
  returnRequest: AdminReturnRequest | null;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (
    returnId: string,
    refundReference: string,
  ) => void | Promise<void>;
}

interface CompleteReturnRefundModalBodyProps {
  returnRequest: AdminReturnRequest;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (
    returnId: string,
    refundReference: string,
  ) => void | Promise<void>;
}

function CompleteReturnRefundModalBody({
  returnRequest,
  submitting,
  onClose,
  onConfirm,
}: CompleteReturnRefundModalBodyProps) {
  const [refundReference, setRefundReference] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = refundReference.trim();

    if (!trimmed) {
      setError("Vui lòng nhập mã giao dịch / mã tham chiếu hoàn tiền.");
      return;
    }

    if (trimmed.length > MAX_REFERENCE_LENGTH) {
      setError(
        `Mã tham chiếu không được vượt quá ${MAX_REFERENCE_LENGTH} ký tự.`,
      );
      return;
    }

    setError("");
    await onConfirm(returnRequest.id, trimmed);
  };

  return (
    <div
      onClick={() => !submitting && onClose()}
      className="fixed inset-0 z-160 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-lg w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
              <BanknotesIcon className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-800">
              Xác nhận hoàn tiền đơn hàng
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition cursor-pointer disabled:opacity-50"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-200/70 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Mã đơn hàng:</span>
              <span className="font-mono font-bold text-slate-900">
                #{returnRequest.orderCode}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Khách hàng:</span>
              <span className="font-semibold text-slate-800">
                {returnRequest.customerName || "Khách hàng"}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70">
              <span className="text-slate-600 font-semibold">
                Số tiền cần hoàn trả:
              </span>
              <span className="font-black text-rose-600 text-base">
                {(returnRequest.refundAmount || 0).toLocaleString("vi-VN")}đ
              </span>
            </div>
            {returnRequest.reason && (
              <div className="pt-1.5 border-t border-slate-200/70 text-slate-600">
                <span className="text-slate-500">Lý do: </span>
                <span className="italic">{returnRequest.reason}</span>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                Mã tham chiếu giao dịch hoàn tiền (VNPay / Ngân hàng){" "}
                <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400 font-mono">
                {refundReference.length}/{MAX_REFERENCE_LENGTH}
              </span>
            </div>
            <input
              type="text"
              value={refundReference}
              maxLength={MAX_REFERENCE_LENGTH}
              disabled={submitting}
              onChange={(e) => {
                setRefundReference(e.target.value);
                if (error) setError("");
              }}
              placeholder="VD: VNPAY-REF-20261201-987654 hoặc FT26335..."
              className={`w-full px-3 py-2 text-xs font-mono border rounded-lg focus:outline-none transition ${
                error
                  ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
                  : "border-slate-200 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
              }`}
            />
            {error && (
              <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 mt-1">
                <ExclamationCircleIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}
            <p className="text-[11px] text-slate-400 mt-1.5">
              Lưu ý: Chỉ bấm xác nhận sau khi đã thực hiện lệnh hoàn tiền trên
              cổng VNPay Merchant hoặc chuyển khoản ngân hàng cho khách.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs rounded-lg transition cursor-pointer disabled:opacity-50"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition cursor-pointer shadow-xs"
            >
              {submitting ? "Đang xác nhận..." : "Xác nhận đã hoàn tiền"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CompleteReturnRefundModal({
  isOpen,
  returnRequest,
  submitting,
  onClose,
  onConfirm,
}: CompleteReturnRefundModalProps) {
  if (!isOpen || !returnRequest) return null;

  return (
    <CompleteReturnRefundModalBody
      key={returnRequest.id}
      returnRequest={returnRequest}
      submitting={submitting}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
