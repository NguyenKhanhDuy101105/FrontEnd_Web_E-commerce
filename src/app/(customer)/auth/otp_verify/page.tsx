import { Suspense } from "react";
import OtpVerifyForm from "@/src/components/auth/OtpVerifyForm";

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="text-center py-10">Đang tải...</div>}>
      <OtpVerifyForm />
    </Suspense>
  );
}
