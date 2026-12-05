"use client";

import { useEffect, useState, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  vnpayService,
  VnpayReturnData,
} from "@/src/services/customer/vnpayService";
import {
  CheckCircleIcon,
  XCircleIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";

function formatVnpayDate(rawDate?: string): string {
  if (!rawDate || rawDate.length !== 14) {
    return new Date().toLocaleString("vi-VN");
  }
  const year = rawDate.slice(0, 4);
  const month = rawDate.slice(4, 6);
  const day = rawDate.slice(6, 8);
  const hour = rawDate.slice(8, 10);
  const minute = rawDate.slice(10, 12);
  const second = rawDate.slice(12, 14);
  return `${hour}:${minute}:${second} ${day}/${month}/${year}`;
}

function getVnpayErrorMessage(code?: string): string {
  const errorMap: Record<string, string> = {
    "07": "Giao dịch bị nghi ngờ gian lận.",
    "09": "Thẻ hoặc tài khoản chưa đăng ký dịch vụ InternetBanking.",
    "10": "Xác thực thông tin thẻ không đúng quá 3 lần.",
    "11": "Đã hết hạn chờ thanh toán.",
    "12": "Thẻ hoặc tài khoản hiện đang bị khóa.",
    "13": "Nhập sai mật khẩu xác thực giao dịch (OTP).",
    "24": "Bạn đã hủy giao dịch thanh toán.",
    "51": "Tài khoản không đủ số dư để thực hiện giao dịch.",
    "65": "Tài khoản đã vượt quá hạn mức giao dịch trong ngày.",
    "75": "Ngân hàng thanh toán đang bảo trì.",
    "79": "Nhập sai mật khẩu thanh toán quá số lần quy định.",
  };
  if (!code) return "Không thể xác nhận giao dịch từ VNPAY.";
  return errorMap[code] || `Giao dịch không thành công (Mã lỗi: ${code}).`;
}

function VnpayReturnContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VnpayReturnData | null>(null);
  const [copied, setCopied] = useState(false);
  const hasCalledRef = useRef(false);

  const rawParams = Object.fromEntries(searchParams.entries());
  const amount = rawParams.vnp_Amount
    ? Number(rawParams.vnp_Amount) / 100
    : null;
  const bankCode = rawParams.vnp_BankCode;
  const bankTranNo = rawParams.vnp_BankTranNo || rawParams.vnp_TransactionNo;
  const payDate = formatVnpayDate(rawParams.vnp_PayDate);

  useEffect(() => {
    if (hasCalledRef.current) return;

    const params = Object.fromEntries(searchParams.entries());
    if (Object.keys(params).length === 0) {
      setLoading(false);
      return;
    }

    hasCalledRef.current = true;

    const processVnpayReturn = async () => {
      try {
        const res = await vnpayService.verifyPaymentReturn(params);
        const returnData = res?.data ?? null;
        setResult(returnData);

        if (returnData?.validSignature && returnData?.succeeded) {
          await vnpayService.handleIpn(params);
        }
      } catch (error) {
        console.error("Lỗi xác thực hoặc cập nhật IPN VNPAY:", error);
      } finally {
        setLoading(false);
      }
    };

    processVnpayReturn();
  }, [searchParams]);

  const handleCopyTxnRef = () => {
    if (!result?.txnRef) return;
    navigator.clipboard.writeText(result.txnRef);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white max-w-md w-full rounded-xl border border-slate-200/80 p-8 text-center shadow-xs space-y-3">
          <ArrowPathIcon className="w-7 h-7 animate-spin text-emerald-600 mx-auto" />
          <p className="text-sm font-bold text-slate-800">
            Đang kiểm tra kết quả thanh toán...
          </p>
          <p className="text-xs text-slate-400">
            Vui lòng không đóng trình duyệt trong giây lát.
          </p>
        </div>
      </div>
    );
  }

  const isSuccess = Boolean(result?.validSignature && result?.succeeded);

  return (
    <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 text-center border-b border-slate-100 space-y-2.5">
          {isSuccess ? (
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200/70 flex items-center justify-center mx-auto">
              <CheckCircleIcon className="w-7 h-7 text-emerald-600" />
            </div>
          ) : (
            <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200/70 flex items-center justify-center mx-auto">
              <XCircleIcon className="w-7 h-7 text-rose-600" />
            </div>
          )}

          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900">
              {isSuccess ? "Thanh toán thành công" : "Thanh toán thất bại"}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {isSuccess
                ? "Đơn hàng của bạn đã được ghi nhận thanh toán qua VNPAY."
                : getVnpayErrorMessage(result?.responseCode)}
            </p>
          </div>

          {amount !== null && !Number.isNaN(amount) && (
            <p className="text-2xl font-black text-slate-900 pt-1">
              {amount.toLocaleString("vi-VN")}đ
            </p>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="bg-slate-50 rounded-lg border border-slate-100 p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 shrink-0">Mã giao dịch</span>
              <div className="flex items-center gap-1 min-w-0">
                <span
                  className="font-mono font-semibold text-slate-800 truncate max-w-45"
                  title={result?.txnRef || ""}
                >
                  {result?.txnRef || "—"}
                </span>
                {result?.txnRef && (
                  <button
                    type="button"
                    onClick={handleCopyTxnRef}
                    title="Sao chép"
                    className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer shrink-0"
                  >
                    {copied ? (
                      <ClipboardDocumentCheckIcon className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <ClipboardDocumentIcon className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {bankCode && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Ngân hàng</span>
                <span className="font-semibold text-slate-800">{bankCode}</span>
              </div>
            )}

            {bankTranNo && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Mã VNPAY</span>
                <span className="font-mono font-semibold text-slate-800">
                  {bankTranNo}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Thời gian</span>
              <span className="font-semibold text-slate-800">{payDate}</span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
              <span className="text-slate-500">Trạng thái</span>
              {isSuccess ? (
                <span className="font-semibold text-emerald-600">
                  Đã thanh toán
                </span>
              ) : (
                <span className="font-semibold text-rose-600">
                  Chưa thanh toán
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="w-full py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold rounded-lg transition cursor-pointer"
            >
              Về trang chủ
            </button>

            <button
              type="button"
              onClick={() => router.push("/account/orders")}
              className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition cursor-pointer"
            >
              Xem đơn hàng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VnpayReturnPage() {
  return (
    <Suspense fallback={null}>
      <VnpayReturnContent />
    </Suspense>
  );
}
