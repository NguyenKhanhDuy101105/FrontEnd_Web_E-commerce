"use client";

import React, { useState } from "react";
import {
  PhoneIcon,
  EnvelopeIcon,
  ClockIcon,
  ChevronDownIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { showToast } from "@/src/utils/toast";

const FAQS = [
  {
    question: "Thời gian giao hàng của UrbanMart là bao lâu?",
    answer:
      "Đơn hàng nội thành được giao trong vòng 30 – 60 phút kể từ khi xác nhận. Với đơn đặt ngoài giờ hoạt động của cửa hàng, hệ thống sẽ ưu tiên xử lý vào 7:30 sáng hôm sau.",
  },
  {
    question: "Chính sách đổi trả thực phẩm tươi sống như thế nào?",
    answer:
      "Nếu sản phẩm giao đến bị dập nát, hư hỏng hoặc không đúng mô tả, bạn vui lòng chụp ảnh/quay video trong vòng 2 giờ kể từ lúc nhận hàng để được đổi mới hoặc hoàn tiền 100%.",
  },
  {
    question: "Tôi có thể hủy hoặc thay đổi địa chỉ sau khi đặt đơn không?",
    answer:
      "Bạn có thể hủy đơn trực tiếp trong mục Đơn hàng của tôi khi đơn ở trạng thái Chờ xác nhận. Trường hợp đơn đang được chuẩn bị hoặc đang giao, vui lòng gọi ngay Hotline để được hỗ trợ kịp thời.",
  },
  {
    question: "Phí giao hàng được tính ra sao?",
    answer:
      "Phí giao hàng tính theo khoảng cách từ chi nhánh bạn chọn đến địa chỉ nhận (từ 10.000đ). Đơn hàng từ 300.000đ trở lên sẽ được giảm 50% hoặc miễn phí vận chuyển tùy khu vực.",
  },
  {
    question: "Tôi thanh toán VNPAY nhưng bị trừ tiền mà đơn chưa cập nhật?",
    answer:
      "Hệ thống cổng thanh toán đôi khi trễ 3 – 5 phút. Nếu quá 15 phút trạng thái đơn chưa chuyển sang Đã thanh toán, bạn hãy gửi mã đơn hàng qua form bên cạnh hoặc gọi tổng đài để kiểm tra ngay.",
  },
];

export default function SupportPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [orderCode, setOrderCode] = useState("");
  const [topic, setTopic] = useState("ORDER");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      showToast.error("Vui lòng nhập họ tên của bạn");
      return;
    }
    if (!phone.trim() || !/^0\d{9}$/.test(phone.trim())) {
      showToast.error("Số điện thoại không hợp lệ (gồm 10 chữ số)");
      return;
    }
    if (!content.trim()) {
      showToast.error("Vui lòng nhập nội dung cần hỗ trợ");
      return;
    }

    setSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 600));
      setSubmitted(true);
      showToast.success("Đã gửi yêu cầu hỗ trợ. Nhân viên sẽ liên hệ sớm!");
      setContent("");
      setOrderCode("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 space-y-10">
      {/* Tiêu đề trang */}
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Trung tâm Chăm sóc khách hàng
        </h1>
        <p className="text-sm text-slate-600 mt-1.5">
          Hỗ trợ giải đáp thắc mắc về đơn hàng, giao nhận và chính sách đổi trả
          tại UrbanMart.
        </p>
      </div>

      {/* 3 kênh liên hệ nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white border border-slate-200 rounded-xl flex items-start gap-3.5">
          <PhoneIcon className="w-5 h-5 text-[#0d5c3a] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-slate-500">
              Tổng đài hỗ trợ
            </p>
            <a
              href="tel:19006868"
              className="text-base font-bold text-slate-900 hover:text-[#0d5c3a] block mt-0.5"
            >
              1900 6868
            </a>
            <p className="text-xs text-slate-500 mt-0.5">
              Miễn phí cước gọi nội mạng
            </p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl flex items-start gap-3.5">
          <EnvelopeIcon className="w-5 h-5 text-[#0d5c3a] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-slate-500">Email CSKH</p>
            <a
              href="mailto:cskh@urbanmart.vn"
              className="text-base font-bold text-slate-900 hover:text-[#0d5c3a] block mt-0.5"
            >
              cskh@urbanmart.vn
            </a>
            <p className="text-xs text-slate-500 mt-0.5">
              Phản hồi trong vòng 2 giờ
            </p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl flex items-start gap-3.5">
          <ClockIcon className="w-5 h-5 text-[#0d5c3a] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-slate-500">
              Thời gian làm việc
            </p>
            <p className="text-base font-bold text-slate-900 mt-0.5">
              07:00 – 22:00
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Tất cả các ngày trong tuần
            </p>
          </div>
        </div>
      </div>

      {/* Nội dung chính: Câu hỏi thường gặp + Form gửi yêu cầu */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cột trái: Câu hỏi thường gặp */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Câu hỏi thường gặp
          </h2>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
            {FAQS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-slate-800">
                      {item.question}
                    </span>
                    <ChevronDownIcon
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#0d5c3a]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Cột phải: Gửi yêu cầu hỗ trợ */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Gửi yêu cầu hỗ trợ
          </h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Để lại thông tin bên dưới, nhân viên UrbanMart sẽ liên hệ lại qua
            điện thoại.
          </p>

          {submitted && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Chúng tôi đã tiếp nhận yêu cầu của bạn và sẽ phản hồi sớm nhất
                có thể.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Họ và tên <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nhập họ tên của bạn"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0d5c3a]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Số điện thoại <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09xxxxxxxx"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0d5c3a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mã đơn hàng (nếu có)
                </label>
                <input
                  type="text"
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value)}
                  placeholder="VD: ORD-1024"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0d5c3a]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vấn đề cần hỗ trợ
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0d5c3a]"
              >
                <option value="ORDER">Đơn hàng & Giao nhận</option>
                <option value="REFUND">Đổi trả & Hoàn tiền</option>
                <option value="PAYMENT">Thanh toán & Voucher</option>
                <option value="ACCOUNT">Tài khoản</option>
                <option value="OTHER">Góp ý khác</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nội dung chi tiết <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Mô tả vấn đề bạn đang gặp phải..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0d5c3a]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-[#0d5c3a] hover:bg-[#094229] text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Đang gửi..." : "Gửi yêu cầu"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
