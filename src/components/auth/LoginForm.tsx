"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { GoogleLogin } from "@react-oauth/google";
import {
  PhoneIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  ArrowRightIcon,
  ArrowPathIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import LoadingSpinner from "@/src/components/common/LoadingSpinner";
import { useLoginForm } from "../../hooks/useLoginForm";
import GoogleOnboardingModal from "./GoogleOnboardingModal";

export default function LoginForm() {
  const {
    showPassword,
    toggleShowPassword,
    isRedirecting,
    isGoogleLoading,
    googleBtnWrapperRef,
    loginForm,
    onSubmitLogin,
    pendingLinkEmail,
    cancelLinkAccount,
    handleGoogleClick,
    handleGoogleSuccess,
    handleGoogleError,
    onboardingData,
    onboardingForm,
    onCompleteOnboarding,
    closeOnboardingModal,
  } = useLoginForm();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = loginForm;

  return (
    <>
      {(isRedirecting || isGoogleLoading) && (
        <LoadingSpinner
          fullScreen
          message={
            isGoogleLoading
              ? "Đang xác thực với Google..."
              : "Đang đăng nhập và đồng bộ dữ liệu hệ thống..."
          }
        />
      )}

      <GoogleOnboardingModal
        onboardingData={onboardingData}
        form={onboardingForm}
        onSubmit={onCompleteOnboarding}
        onClose={closeOnboardingModal}
      />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="w-full bg-white p-5 sm:p-8 rounded-3xl border border-slate-100 shadow-xl max-w-140 mx-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center justify-center sm:justify-start w-full sm:w-auto space-x-2.5">
            <div className="relative w-8 h-8">
              <Image
                src="/images/Logo.jpeg"
                alt="UrbanMart Logo"
                fill
                className="object-contain"
                priority
              />
            </div>
            <span className="text-xl font-black tracking-tight text-slate-800">
              Urban<span className="text-emerald-600">Mart</span>
            </span>
          </div>

          <div className="hidden sm:flex items-center bg-slate-100 p-1.5 rounded-full text-xs font-semibold">
            <span className="px-4 py-2 bg-[#0d5c3a] text-white rounded-full shadow-xs">
              Đăng nhập
            </span>
            <Link
              href="/auth/register"
              className="px-4 py-2 text-slate-600 hover:text-slate-800 transition-colors"
            >
              Đăng ký
            </Link>
          </div>
        </div>

        <div className="mb-6 text-left">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-center">
            Đăng nhập UrbanMart
          </h2>
        </div>

        {pendingLinkEmail && (
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-800 leading-relaxed flex items-start justify-between gap-2">
            <div>
              Tài khoản gắn với email{" "}
              <span className="font-bold">{pendingLinkEmail}</span> đã tồn tại
              trên hệ thống. Vui lòng nhập số điện thoại và mật khẩu bên dưới để
              tự động liên kết với Google.
            </div>
            <button
              type="button"
              onClick={cancelLinkAccount}
              className="text-amber-600 hover:text-amber-800 shrink-0 mt-0.5 cursor-pointer"
              title="Hủy liên kết Google"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmitLogin)} className="space-y-5">
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs sm:text-sm font-semibold text-slate-700">
                Số điện thoại <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400 font-medium">
                Định dạng 10 số
              </span>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                <PhoneIcon className="w-4 h-4" />
              </div>
              <input
                type="tel"
                maxLength={10}
                {...register("phone")}
                onInput={(e) => {
                  e.currentTarget.value = e.currentTarget.value
                    .replace(/\D/g, "")
                    .slice(0, 10);
                }}
                placeholder="Nhập số điện thoại"
                className={`w-full pl-11 pr-4 py-3 text-sm bg-slate-50/60 border rounded-2xl focus:outline-none focus:ring-2 focus:bg-white transition-all duration-200 text-slate-800 placeholder-slate-400 ${
                  errors.phone
                    ? "border-red-400 focus:ring-red-400"
                    : "border-slate-200 focus:ring-emerald-600"
                }`}
              />
            </div>
            {errors.phone && (
              <p className="text-xs text-red-500 mt-1 font-medium animate-fadeIn">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs sm:text-sm font-semibold text-slate-700">
                Mật khẩu <span className="text-red-500">*</span>
              </label>

              <Link
                href="/auth/forgot_pass"
                className="text-xs font-semibold text-[#0d5c3a] hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                <LockClosedIcon className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                {...register("password")}
                placeholder="Nhập mật khẩu của bạn"
                className={`w-full pl-11 pr-11 py-3 text-sm bg-slate-50/60 border rounded-2xl focus:outline-none focus:ring-2 focus:bg-white transition-all duration-200 text-slate-800 placeholder-slate-400 ${
                  errors.password
                    ? "border-red-400 focus:ring-red-400"
                    : "border-slate-200 focus:ring-emerald-600"
                }`}
              />
              <button
                type="button"
                onClick={toggleShowPassword}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? (
                  <EyeSlashIcon className="w-4 h-4" />
                ) : (
                  <EyeIcon className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-red-500 mt-1 font-medium animate-fadeIn">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-start space-x-2.5">
              <input
                type="checkbox"
                id="acceptTerms"
                {...register("acceptTerms")}
                className="mt-1 w-4 h-4 text-[#0d5c3a] bg-slate-50 border-slate-300 rounded focus:ring-0 focus:outline-none cursor-pointer shrink-0"
              />
              <label
                htmlFor="acceptTerms"
                className="text-xs sm:text-sm text-slate-600 leading-relaxed text-justify cursor-pointer select-none"
              >
                Bằng việc đánh dấu vào ô này, Tôi xác nhận đã đọc và đồng ý với{" "}
                <Link
                  href="/privacy-policy"
                  target="_blank"
                  className="font-semibold text-emerald-700 hover:underline inline-flex items-center gap-0.5"
                >
                  Chính sách bảo mật
                </Link>{" "}
                của UrbanMart, bao gồm quyền thu thập, sử dụng và tiết lộ dữ
                liệu cá nhân của tôi theo pháp luật quy định.
              </label>
            </div>
            {errors.acceptTerms && (
              <p className="text-xs text-red-500 font-medium pl-6 animate-fadeIn">
                {errors.acceptTerms.message}
              </p>
            )}
          </div>

          <motion.button
            whileHover={{ scale: 1.005 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={isSubmitting || isRedirecting || isGoogleLoading}
            className="w-full py-3.5 px-4 bg-[#0d5c3a] hover:bg-[#09472d] text-white font-bold text-sm sm:text-base rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-70 mt-2"
          >
            {isSubmitting || isRedirecting ? (
              <ArrowPathIcon className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <span>
                  {pendingLinkEmail
                    ? "Đăng nhập & Liên kết Google"
                    : "Đăng nhập"}
                </span>
                <ArrowRightIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              </>
            )}
          </motion.button>
        </form>

        <div className="relative my-7">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-3 text-slate-400 font-medium">
              Hoặc tiếp tục với
            </span>
          </div>
        </div>

        <div ref={googleBtnWrapperRef} className="hidden">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
          />
        </div>

        <button
          type="button"
          onClick={handleGoogleClick}
          disabled={isGoogleLoading || isSubmitting || isRedirecting}
          className="w-full py-3 px-4 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 text-slate-700 font-semibold text-xs sm:text-sm rounded-2xl transition-all duration-200 flex items-center justify-center space-x-2.5 cursor-pointer shadow-2xs disabled:opacity-70"
        >
          {isGoogleLoading ? (
            <ArrowPathIcon className="w-4 h-4 animate-spin text-slate-600" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          )}
          <span>
            {isGoogleLoading
              ? "Đang kết nối Google..."
              : "Đăng nhập với Google"}
          </span>
        </button>

        <div className="mt-8 text-center text-xs sm:text-sm text-slate-600">
          Chưa có tài khoản?{" "}
          <Link
            href="/auth/register"
            className="font-bold text-[#0d5c3a] hover:underline transition-all"
          >
            Đăng ký ngay
          </Link>
        </div>
      </motion.div>
    </>
  );
}
