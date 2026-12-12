"use client";

import { motion } from "framer-motion";
import { UseFormReturn } from "react-hook-form";
import { ArrowPathIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { GoogleAuthData } from "@/src/services/customer/authService";
import { OnboardingFormData } from "../../hooks/useLoginForm";

interface GoogleOnboardingModalProps {
  onboardingData: GoogleAuthData | null;
  form: UseFormReturn<OnboardingFormData>;
  onSubmit: (data: OnboardingFormData) => Promise<void>;
  onClose: () => void;
}

export default function GoogleOnboardingModal({
  onboardingData,
  form,
  onSubmit,
  onClose,
}: GoogleOnboardingModalProps) {
  if (!onboardingData) return null;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const today = new Date().toLocaleDateString("en-CA");

  return (
    <div className="fixed inset-0 z-101 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-white rounded-xl p-6 sm:p-7 shadow-2xl border border-slate-100 relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 cursor-pointer"
          aria-label="Đóng"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-bold text-slate-900 mb-1">
          Hoàn tất hồ sơ UrbanMart
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 mb-5">
          Xin chào{" "}
          <span className="font-semibold text-slate-700">
            {onboardingData.fullName || onboardingData.email}
          </span>
          , vui lòng cung cấp thêm thông tin để kích hoạt tài khoản.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Số điện thoại */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Số điện thoại <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">
                Bắt buộc đủ 10 số
              </span>
            </div>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              {...register("phone")}
              onInput={(e) => {
                const digitsOnly = e.currentTarget.value
                  .replace(/\D/g, "")
                  .slice(0, 10);
                e.currentTarget.value = digitsOnly;
                setValue("phone", digitsOnly, { shouldValidate: true });
              }}
              placeholder="Nhập số điện thoại (VD: 0912345678)"
              className={`w-full px-4 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 transition-colors ${
                errors.phone
                  ? "border-red-400 focus:ring-red-400 bg-red-50/30"
                  : "border-slate-200 focus:ring-emerald-600"
              }`}
            />
            {errors.phone && (
              <p className="text-xs text-red-500 mt-1 font-medium">
                {errors.phone.message}
              </p>
            )}
          </div>

          {/* Ngày sinh */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ngày sinh <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              min="1900-01-01"
              max={today}
              {...register("birthDate")}
              className={`w-full px-4 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 transition-colors ${
                errors.birthDate
                  ? "border-red-400 focus:ring-red-400 bg-red-50/30"
                  : "border-slate-200 focus:ring-emerald-600"
              }`}
            />
            {errors.birthDate && (
              <p className="text-xs text-red-500 mt-1 font-medium">
                {errors.birthDate.message}
              </p>
            )}
          </div>

          {/* Giới tính */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Giới tính <span className="text-red-500">*</span>
            </label>
            <select
              {...register("gender")}
              className={`w-full px-4 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 transition-colors ${
                errors.gender
                  ? "border-red-400 focus:ring-red-400 bg-red-50/30"
                  : "border-slate-200 focus:ring-emerald-600"
              }`}
            >
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
              <option value="OTHER">Khác</option>
            </select>
            {errors.gender && (
              <p className="text-xs text-red-500 mt-1 font-medium">
                {errors.gender.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-[#0d5c3a] hover:bg-[#09472d] text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-2"
          >
            {isSubmitting ? (
              <ArrowPathIcon className="w-4 h-4 animate-spin" />
            ) : (
              "Hoàn tất & Đăng nhập"
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
