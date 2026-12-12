"use client";

import { useRouter } from "next/navigation";
import { TruckIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { ChatSuggestedOrder } from "@/src/services/customer/aiService";

interface OrderStatusCardsProps {
  orders?: ChatSuggestedOrder[];
}

function getOrderBadgeStyle(status: string): string {
  const normalized = status?.toUpperCase();
  if (normalized === "DELIVERED" || normalized === "COMPLETED") {
    return "bg-emerald-100 text-emerald-700";
  }
  if (normalized === "CANCELLED" || normalized === "FAILED") {
    return "bg-rose-100 text-rose-700";
  }
  if (normalized === "SHIPPING" || normalized === "READY_FOR_PICKUP") {
    return "bg-sky-100 text-sky-700";
  }
  return "bg-amber-100 text-amber-700";
}

export default function OrderStatusCards({ orders }: OrderStatusCardsProps) {
  const router = useRouter();

  if (!orders || orders.length === 0) return null;

  return (
    <div className="space-y-2 pt-1">
      {orders.map((order) => (
        <div
          key={order.orderId}
          onClick={() => router.push(`/orders/${order.orderId}`)}
          className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/80 hover:border-emerald-400 hover:bg-white transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <TruckIcon className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-mono font-bold text-xs text-slate-800 truncate">
                #{order.orderCode}
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0 ${getOrderBadgeStyle(
                order.status,
              )}`}
            >
              {order.statusLabel}
            </span>
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-600">
            <span>
              {order.itemCount} sản phẩm •{" "}
              <strong className="text-slate-900">
                {order.totalAmount.toLocaleString("vi-VN")}đ
              </strong>
            </span>
            <span className="text-emerald-600 font-semibold flex items-center group-hover:translate-x-0.5 transition-transform">
              Chi tiết
              <ChevronRightIcon className="w-3 h-3 ml-0.5" />
            </span>
          </div>

          {order.estimatedDelivery && (
            <p className="mt-1 text-[10px] text-slate-500">
              Dự kiến giao: <strong>{order.estimatedDelivery}</strong>
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
