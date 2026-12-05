import { Suspense } from "react";
import ResetPassForm from "@/src/components/auth/ResetPasswordForm";
export default function ResetPassPage() {
  return (
    <Suspense fallback={<div className="text-center py-10">Đang tải...</div>}>
      <ResetPassForm />
    </Suspense>
  );
}
