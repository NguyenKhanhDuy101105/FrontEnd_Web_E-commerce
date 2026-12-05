"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  XMarkIcon,
  MapPinIcon,
  ClockIcon,
  PhoneIcon,
  UserIcon,
  CreditCardIcon,
  ArrowUturnLeftIcon,
} from "@heroicons/react/24/outline";
import orderService, {
  OrderDetail,
  OrderStatus,
} from "@/src/services/customer/orderService";
import orderReturnService, {
  OrderReturnRequest,
  ReturnStatus,
} from "@/src/services/customer/orderReturnService";
import { showToast } from "@/src/utils/toast";

interface OrderDetailModalProps {
  orderId: string | null;
  onClose: () => void;
  onOrderUpdated?: () => void;
}

const getStatusBadge = (status: OrderStatus) => {
  switch (status) {
    case "PENDING":
      return (
        <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200/60 rounded-full text-[11px] font-bold">
          Chờ xác nhận
        </span>
      );
    case "PROCESSING":
      return (
        <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200/60 rounded-full text-[11px] font-bold">
          Đang đóng gói
        </span>
      );
    case "READY_FOR_PICKUP":
      return (
        <span className="px-2.5 py-1 bg-sky-50 text-sky-700 border border-sky-200/60 rounded-full text-[11px] font-bold">
          Sẵn sàng lấy hàng
        </span>
      );
    case "SHIPPING":
      return (
        <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200/60 rounded-full text-[11px] font-bold">
          Đang vận chuyển
        </span>
      );
    case "DELIVERED_PENDING_CONFIRMATION":
      return (
        <span className="px-2.5 py-1 bg-amber-100 text-amber-800 border border-amber-300/80 rounded-full text-[11px] font-bold">
          Đã giao hàng
        </span>
      );
    case "DELIVERY_FAILED":
      return (
        <span className="px-2.5 py-1 bg-orange-50 text-orange-700 border border-orange-200/60 rounded-full text-[11px] font-bold">
          Giao thất bại
        </span>
      );
    case "COMPLETED":
      return (
        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-full text-[11px] font-bold">
          Đã hoàn thành
        </span>
      );
    case "CANCELLED":
      return (
        <span className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200/60 rounded-full text-[11px] font-bold">
          Đã hủy
        </span>
      );
    case "RETURNED":
      return (
        <span className="px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200/60 rounded-full text-[11px] font-bold">
          Trả hàng
        </span>
      );
    default:
      return (
        <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full text-[11px] font-bold">
          {status}
        </span>
      );
  }
};

const getPaymentMethodLabel = (method?: string) => {
  if (method === "VNPAY") {
    return "VNPay - Thanh toán trực tuyến VNPay";
  }
  return "COD - Thanh toán khi nhận hàng";
};

const getPaymentStatusBadge = (paymentStatus?: string) => {
  if (paymentStatus === "PAID") {
    return (
      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-full text-[11px] font-bold">
        Đã thanh toán
      </span>
    );
  }
  if (
    paymentStatus === "REFUND_PENDING" ||
    paymentStatus === "REFUND_REQUIRED"
  ) {
    return (
      <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200/60 rounded-full text-[11px] font-bold">
        Đã thanh toán (Đang hoàn tiền)
      </span>
    );
  }
  if (paymentStatus === "REFUNDED") {
    return (
      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-full text-[11px] font-bold">
        Đã hoàn tiền
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200/60 rounded-full text-[11px] font-bold">
      Chưa thanh toán
    </span>
  );
};

const getReturnStatusBadge = (status: ReturnStatus) => {
  switch (status) {
    case "REQUESTED":
      return (
        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200/60 rounded-full text-[11px] font-bold">
          Đang yêu cầu hoàn hàng
        </span>
      );
    case "APPROVED":
      return (
        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200/60 rounded-full text-[11px] font-bold">
          Đã duyệt yêu cầu hoàn hàng
        </span>
      );
    case "REFUND_PENDING":
      return (
        <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200/60 rounded-full text-[11px] font-bold">
          Đã nhận hàng hoàn - Đang chờ hoàn tiền
        </span>
      );
    case "REFUNDED":
      return (
        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-full text-[11px] font-bold">
          Hoàn hàng & hoàn tiền thành công
        </span>
      );
    case "REJECTED":
      return (
        <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200/60 rounded-full text-[11px] font-bold">
          Yêu cầu hoàn hàng bị từ chối
        </span>
      );
    default:
      return (
        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200/60 rounded-full text-[11px] font-bold">
          Đang yêu cầu hoàn hàng
        </span>
      );
  }
};

export default function OrderDetailModal({
  orderId,
  onClose,
  onOrderUpdated,
}: OrderDetailModalProps) {
  const router = useRouter();
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [latestReturn, setLatestReturn] = useState<OrderReturnRequest | null>(
    null,
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [confirming, setConfirming] = useState<boolean>(false);

  useEffect(() => {
    if (!orderId) return;

    const fetchDetail = async () => {
      setLoading(true);
      setLatestReturn(null);
      try {
        const res = await orderService.getOrderById(orderId);
        if (res.status === "success" && res.data) {
          setDetail(res.data);

          if (
            res.data.status === "COMPLETED" ||
            res.data.status === "RETURNED"
          ) {
            try {
              const returnRes =
                await orderReturnService.getOrderReturns(orderId);
              if (
                returnRes.status === "success" &&
                Array.isArray(returnRes.data) &&
                returnRes.data.length > 0
              ) {
                const sorted = [...returnRes.data].sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
                );
                setLatestReturn(sorted[0]);
              }
            } catch {
              // Bỏ qua nếu đơn chưa có phiếu hoàn hàng
            }
          }
        }
      } catch (error) {
        console.error("Lỗi khi lấy chi tiết đơn hàng:", error);
        showToast.error("Không thể tải thông tin chi tiết đơn hàng!");
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [orderId]);

  useEffect(() => {
    if (!orderId) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [orderId, onClose]);

  const parsedReturnReason = useMemo(() => {
    const raw = latestReturn?.reason || "";
    const marker = "| Hoàn tiền:";
    const markerIndex = raw.indexOf(marker);

    if (markerIndex === -1) {
      return { reasonText: raw, bankInfo: "" };
    }

    return {
      reasonText: raw.slice(0, markerIndex).trim(),
      bankInfo: raw.slice(markerIndex + marker.length).trim(),
    };
  }, [latestReturn?.reason]);

  if (!orderId) return null;

  const handleProductClick = (productId: string) => {
    onClose();
    router.push(`/products/${productId}`);
  };

  const handleConfirmReceived = async () => {
    if (!detail) return;
    setConfirming(true);
    try {
      const res = await orderService.confirmReceived(detail.id);
      if (res.status === "success") {
        showToast.success("Xác nhận đã nhận hàng thành công!");
        setDetail(res.data);
        if (onOrderUpdated) onOrderUpdated();
      }
    } catch (error) {
      console.error("Lỗi xác nhận nhận hàng:", error);
      showToast.error("Xác nhận thất bại. Vui lòng thử lại!");
    } finally {
      setConfirming(false);
    }
  };

  const canConfirmReceived =
    detail?.status === "SHIPPING" ||
    detail?.status === "DELIVERED_PENDING_CONFIRMATION" ||
    detail?.status === "READY_FOR_PICKUP";

  const extendedDetail = detail as
    | (OrderDetail & { returnStatus?: ReturnStatus })
    | null;
  const activeReturnStatus =
    latestReturn?.status || extendedDetail?.returnStatus || null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-101 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-start justify-between bg-slate-50 gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-base sm:text-lg text-slate-800 truncate">
              Chi tiết đơn hàng #{detail?.orderCode || "..."}
            </h3>
            <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 pr-2">
              <p className="text-xs text-slate-500">
                Ngày đặt:{" "}
                {detail?.createdAt
                  ? new Date(detail.createdAt).toLocaleString("vi-VN")
                  : "..."}
              </p>
              {detail && (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-500">Trạng thái:</span>
                  {getStatusBadge(detail.status as OrderStatus)}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition cursor-pointer shrink-0"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Đang tải chi tiết đơn hàng...
            </div>
          ) : !detail ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Không tìm thấy thông tin đơn hàng
            </div>
          ) : (
            <>
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 space-y-2 text-xs">
                <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200/60 pb-1">
                  Thông tin giao hàng
                </h4>
                <div className="flex items-center gap-2 text-slate-700">
                  <UserIcon className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="font-semibold">{detail.recipientName}</span>
                  <span className="text-slate-400">|</span>
                  <PhoneIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{detail.recipientPhone}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-600">
                  <MapPinIcon className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    {detail.shippingAddress || "Nhận trực tiếp tại cửa hàng"}
                  </span>
                </div>
                {detail.receiveFrom && detail.receiveTo && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <ClockIcon className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      Khung giờ nhận:{" "}
                      {new Date(detail.receiveFrom).toLocaleTimeString(
                        "vi-VN",
                        { hour: "2-digit", minute: "2-digit" },
                      )}{" "}
                      -{" "}
                      {new Date(detail.receiveTo).toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      (
                      {new Date(detail.receiveFrom).toLocaleDateString("vi-VN")}
                      )
                    </span>
                  </div>
                )}
                {detail.note && (
                  <div className="text-slate-500 italic pt-1 border-t border-slate-200/60">
                    Ghi chú: {detail.note}
                  </div>
                )}
              </div>

              <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 space-y-2 text-xs">
                <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200/60 pb-1 flex items-center gap-1.5">
                  <CreditCardIcon className="w-4 h-4 text-slate-500" />
                  <span>Thông tin thanh toán</span>
                </h4>
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600">
                  <span>Phương thức thanh toán:</span>
                  <span className="font-semibold text-slate-800">
                    {getPaymentMethodLabel(detail.paymentMethod)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600">
                  <span>Trạng thái thanh toán:</span>
                  {getPaymentStatusBadge(detail.paymentStatus)}
                </div>
              </div>

              {activeReturnStatus && (
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 space-y-2 text-xs">
                  <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200/60 pb-1 flex items-center gap-1.5">
                    <ArrowUturnLeftIcon className="w-4 h-4 text-purple-600" />
                    <span>Thông tin hoàn hàng</span>
                  </h4>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600">
                    <span>Trạng thái hoàn hàng:</span>
                    {getReturnStatusBadge(activeReturnStatus)}
                  </div>
                  {typeof latestReturn?.refundAmount === "number" &&
                    latestReturn.refundAmount > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600">
                        <span>Số tiền hoàn trả:</span>
                        <span className="font-bold text-rose-600">
                          {latestReturn.refundAmount.toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                    )}
                  {parsedReturnReason.reasonText && (
                    <div className="text-slate-600 pt-1 border-t border-slate-200/60">
                      <span className="text-slate-500">Lý do hoàn hàng: </span>
                      <span className="font-medium text-slate-800">
                        {parsedReturnReason.reasonText}
                      </span>
                    </div>
                  )}
                  {parsedReturnReason.bankInfo && (
                    <div className="text-slate-600">
                      <span className="text-slate-500">
                        Tài khoản nhận hoàn tiền:{" "}
                      </span>
                      <span className="font-mono font-semibold text-emerald-700">
                        {parsedReturnReason.bankInfo}
                      </span>
                    </div>
                  )}
                  {latestReturn?.adminNote && (
                    <div className="text-slate-600 italic pt-1 border-t border-slate-200/60">
                      <span className="text-slate-500 not-italic">
                        Phản hồi từ cửa hàng:{" "}
                      </span>
                      <span>{latestReturn.adminNote}</span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <h4 className="font-bold text-xs text-slate-800 mb-3">
                  Sản phẩm trong đơn ({detail.items?.length || 0})
                </h4>
                <div className="border border-slate-100 rounded-lg overflow-hidden p-1">
                  <div className="max-h-52.5 overflow-y-auto divide-y divide-slate-100 pr-1 scrollbar-thin scrollbar-thumb-slate-200">
                    {detail.items?.map((item) => (
                      <div
                        key={item.productId}
                        onClick={() => handleProductClick(item.productId)}
                        className="py-3 px-2 flex items-center gap-3 hover:bg-slate-50 transition-colors cursor-pointer group"
                      >
                        <div className="relative w-12 h-12 rounded-lg border border-slate-100 overflow-hidden shrink-0 bg-white">
                          <Image
                            src={item.imageUrl || "/images/Banner1.jpeg"}
                            alt={item.productName}
                            fill
                            className="object-contain p-1 group-hover:scale-105 transition-transform duration-200"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate group-hover:text-green-600 transition-colors">
                            {item.productName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {item.unitPrice.toLocaleString("vi-VN")}đ x{" "}
                            {item.quantity} {item.unit}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-slate-900 shrink-0">
                          {item.totalPrice.toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-xs pt-2">
                <div className="flex justify-between text-slate-500">
                  <span>Tiền hàng</span>
                  <span>{detail.subtotal.toLocaleString("vi-VN")}đ</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Phí vận chuyển</span>
                  <span>+{detail.shippingFee.toLocaleString("vi-VN")}đ</span>
                </div>
                {detail.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Giảm giá Voucher</span>
                    <span>
                      -{detail.discountAmount.toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-100">
                  <span>Tổng thanh toán</span>
                  <span className="text-rose-600 text-base font-black">
                    {detail.totalAmount.toLocaleString("vi-VN")}đ
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {detail && (
          <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer"
            >
              Đóng
            </button>

            {canConfirmReceived && (
              <button
                type="button"
                onClick={handleConfirmReceived}
                disabled={confirming}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition shadow-xs cursor-pointer"
              >
                {confirming
                  ? "Đang xử lý..."
                  : detail.status === "READY_FOR_PICKUP"
                    ? "Xác nhận đã lấy hàng"
                    : "Đã nhận được hàng"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
