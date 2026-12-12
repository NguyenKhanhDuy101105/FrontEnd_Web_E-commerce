import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import axios from "axios";
import Cookies from "js-cookie";
import { CredentialResponse } from "@react-oauth/google";
import {
  authService,
  GoogleAuthData,
} from "@/src/services/customer/authService";
import { branchService } from "@/src/services/store/branchService";
import { showToast } from "@/src/utils/toast";

export const loginSchema = yup.object().shape({
  phone: yup
    .string()
    .required("Vui lòng nhập số điện thoại")
    .matches(/(84|0[3|5|7|8|9])+([0-9]{8})\b/, "Số điện thoại không hợp lệ"),
  password: yup
    .string()
    .test("required-no-only-spaces", "Vui lòng nhập mật khẩu", (value) =>
      Boolean(value && value.trim().length > 0),
    )
    .test(
      "no-spaces",
      "Mật khẩu không được chứa khoảng trắng",
      (value) => !value || !/\s/.test(value),
    )
    .min(8, "Mật khẩu tối thiểu 8 ký tự")
    .required("Vui lòng nhập mật khẩu"),
  acceptTerms: yup
    .boolean()
    .oneOf([true], "Bạn cần đồng ý với Chính sách bảo mật để đăng nhập"),
});

export const onboardingSchema = yup.object().shape({
  phone: yup
    .string()
    .required("Vui lòng nhập số điện thoại")
    .matches(/^[0-9]+$/, "Số điện thoại chỉ được chứa chữ số")
    .length(10, "Số điện thoại phải có đúng 10 chữ số")
    .matches(
      /^0[3|5|7|8|9][0-9]{8}$/,
      "Số điện thoại không đúng định dạng Việt Nam (bắt đầu bằng 03, 05, 07, 08, 09)",
    ),
  birthDate: yup
    .string()
    .required("Vui lòng chọn ngày sinh")
    .test(
      "not-in-future",
      "Ngày sinh không được lớn hơn ngày hiện tại",
      (value) => {
        if (!value) return false;
        const selectedDate = new Date(value);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        return selectedDate <= today;
      },
    )
    .test("valid-min-year", "Năm sinh không hợp lệ", (value) => {
      if (!value) return false;
      const year = new Date(value).getFullYear();
      return year >= 1900;
    }),
  gender: yup
    .string()
    .oneOf(["MALE", "FEMALE", "OTHER"], "Giới tính không hợp lệ")
    .required("Vui lòng chọn giới tính"),
});

export type LoginFormData = yup.InferType<typeof loginSchema>;
export type OnboardingFormData = yup.InferType<typeof onboardingSchema>;

interface LoginUserPayload {
  id?: string;
  accountId?: string;
  branchId?: string;
  role?: string;
  [key: string]: unknown;
}

interface LoginResponseData {
  accessToken?: string;
  user?: LoginUserPayload;
}

const extractBackendMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    (error as { response?: { data?: { message?: string } } }).response?.data
      ?.message
  ) {
    return (error as { response: { data: { message: string } } }).response.data
      .message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "";
};

const resolveLoginErrorMessage = (
  error: unknown,
  fallbackMessage: string,
): string => {
  const rawMessage = extractBackendMessage(error);
  const normalized = rawMessage.toLowerCase();

  if (
    normalized.includes("bị khóa") ||
    normalized.includes("locked") ||
    normalized.includes("blocked")
  ) {
    return "Tài khoản của bạn bị khóa vui lòng liên hệ quản trị viên";
  }

  if (
    normalized.includes("thông tin đăng nhập không hợp lệ") ||
    normalized.includes("không chính xác") ||
    normalized.includes("invalid credentials")
  ) {
    return "Số điện thoại hoặc mật khẩu không chính xác.";
  }

  return rawMessage || fallbackMessage;
};

export function useLoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [onboardingData, setOnboardingData] = useState<GoogleAuthData | null>(
    null,
  );
  const [pendingLinkEmail, setPendingLinkEmail] = useState<string | null>(null);
  const [pendingGoogleIdToken, setPendingGoogleIdToken] = useState<
    string | null
  >(null);

  const googleBtnWrapperRef = useRef<HTMLDivElement>(null);

  const loginForm = useForm<LoginFormData>({
    resolver: yupResolver(loginSchema),
    mode: "onChange",
  });

  const onboardingForm = useForm<OnboardingFormData>({
    resolver: yupResolver(onboardingSchema),
    mode: "onChange",
    defaultValues: {
      phone: "",
      birthDate: "",
      gender: "MALE",
    },
  });

  const handleLoginSuccess = async (resData: LoginResponseData) => {
    const { accessToken, user } = resData;
    const role = user?.role || "CUSTOMER";

    if (accessToken) {
      localStorage.setItem("token", accessToken);
      localStorage.setItem("accessToken", accessToken);
      Cookies.set("token", accessToken, { expires: 7, path: "/" });
    }
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    }
    if (role) {
      Cookies.set("role", role, { expires: 7, path: "/" });
    }

    const normalizedRole = role.toUpperCase();
    let targetPath = "/";

    if (normalizedRole === "BRANCH") {
      try {
        const branchRes = await branchService.getBranches({
          page: 0,
          size: 100,
        });
        const branchList = branchRes.data?.content || [];

        const currentUserId = user?.id || user?.accountId;
        const userBranchId = user?.branchId;

        const matchedBranch = branchList.find(
          (b) =>
            (currentUserId && b.accountId === currentUserId) ||
            (userBranchId && b.id === userBranchId),
        );

        if (matchedBranch) {
          const serializedBranch = JSON.stringify(matchedBranch);
          localStorage.setItem("branchId", matchedBranch.id);
          localStorage.setItem("currentBranch", serializedBranch);
          localStorage.setItem("selectedBranchId", matchedBranch.id);
          localStorage.setItem("selectedBranch", serializedBranch);
          Cookies.set("branchId", matchedBranch.id, {
            expires: 7,
            path: "/",
          });
          window.dispatchEvent(new Event("branch-updated"));

          showToast.success(
            `Đăng nhập thành công! Chi nhánh: ${matchedBranch.name}`,
          );
        } else {
          showToast.success(
            "Đăng nhập thành công! Đang chuyển đến không gian chi nhánh.",
          );
        }
      } catch (branchError) {
        console.error("Lỗi lấy thông tin chi nhánh:", branchError);
        showToast.success("Đăng nhập thành công!");
      }

      targetPath = "/store";
    } else {
      showToast.success("Đăng nhập thành công!");
      switch (normalizedRole) {
        case "ADMIN":
          targetPath = "/admin/dashboard";
          break;
        case "CUSTOMER":
        default:
          targetPath = "/";
          break;
      }
    }

    setIsRedirecting(true);
    router.replace(targetPath);
    router.refresh();
  };

  const onSubmitLogin = async (data: LoginFormData) => {
    try {
      const res = await authService.login({
        phone: data.phone,
        password: data.password,
      });

      if (res?.data) {
        const loginPayload = res.data as unknown as LoginResponseData;

        if (loginPayload.accessToken) {
          localStorage.setItem("token", loginPayload.accessToken);
          localStorage.setItem("accessToken", loginPayload.accessToken);
        }

        if (pendingGoogleIdToken) {
          try {
            await authService.linkGoogleAccount({
              idToken: pendingGoogleIdToken,
            });
            showToast.success("Đã liên kết tài khoản Google thành công!");
          } catch (linkError) {
            console.error("Lỗi liên kết Google:", linkError);
            const linkErrorMsg = resolveLoginErrorMessage(
              linkError,
              "Đăng nhập thành công nhưng liên kết tài khoản Google thất bại.",
            );
            showToast.error(linkErrorMsg);
          } finally {
            setPendingGoogleIdToken(null);
            setPendingLinkEmail(null);
          }
        }

        await handleLoginSuccess(loginPayload);
      }
    } catch (error) {
      console.error("Lỗi đăng nhập:", error);
      const errorMessage = resolveLoginErrorMessage(
        error,
        "Số điện thoại hoặc mật khẩu không chính xác.",
      );
      showToast.error(errorMessage);
    }
  };

  const handleGoogleSuccess = async (
    credentialResponse: CredentialResponse,
  ) => {
    const idToken = credentialResponse.credential;
    if (!idToken) {
      showToast.error("Không lấy được mã xác thực từ Google!");
      return;
    }

    try {
      setIsGoogleLoading(true);
      const res = await authService.loginWithGoogle({ idToken });
      const googleData = res.data;

      if (!googleData) {
        showToast.error("Phản hồi từ máy chủ không hợp lệ.");
        return;
      }

      if (googleData.accessToken && googleData.user) {
        await handleLoginSuccess({
          accessToken: googleData.accessToken,
          user: googleData.user as unknown as LoginUserPayload,
        });
        return;
      }

      if (googleData.action === "LINK_ACCOUNT") {
        setPendingGoogleIdToken(idToken);
        setPendingLinkEmail(googleData.email || null);
        showToast.info(
          `Email ${googleData.email || ""} đã tồn tại. Vui lòng đăng nhập bằng mật khẩu để liên kết với Google!`,
        );
        return;
      }

      if (googleData.onboardingToken) {
        setOnboardingData(googleData);
        showToast.info("Vui lòng bổ sung thông tin để hoàn tất tạo tài khoản!");
      }
    } catch (error: unknown) {
      console.error("Lỗi đăng nhập Google:", error);
      const errorMessage = resolveLoginErrorMessage(
        error,
        "Đăng nhập Google thất bại!",
      );
      showToast.error(errorMessage);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleError = () => {
    showToast.error("Đã hủy hoặc lỗi khi đăng nhập bằng Google!");
    setIsGoogleLoading(false);
  };

  const onCompleteOnboarding = async (data: OnboardingFormData) => {
    if (!onboardingData?.onboardingToken) return;

    try {
      const res = await authService.completeGoogleProfile({
        onboardingToken: onboardingData.onboardingToken,
        phone: data.phone,
        birthDate: data.birthDate,
        gender: data.gender,
      });

      if (res?.data) {
        setOnboardingData(null);
        onboardingForm.reset();
        await handleLoginSuccess(res.data as unknown as LoginResponseData);
      }
    } catch (error) {
      console.error("Lỗi hoàn tất hồ sơ Google:", error);
      const errorMessage = resolveLoginErrorMessage(
        error,
        "Không thể hoàn tất đăng ký. Vui lòng kiểm tra lại số điện thoại!",
      );
      showToast.error(errorMessage);
    }
  };

  const handleGoogleClick = () => {
    const isAccepted = loginForm.getValues("acceptTerms");
    if (!isAccepted) {
      loginForm.setError("acceptTerms", {
        type: "manual",
        message: "Bạn cần đồng ý với Chính sách bảo mật để đăng nhập",
      });
      showToast.error("Vui lòng đồng ý với Chính sách bảo mật trước!");
      return;
    }

    const googleBtn = googleBtnWrapperRef.current?.querySelector(
      'div[role="button"]',
    ) as HTMLElement | null;
    if (googleBtn) {
      googleBtn.click();
    } else {
      showToast.error("Dịch vụ Google chưa sẵn sàng, vui lòng thử lại!");
    }
  };

  const closeOnboardingModal = () => {
    setOnboardingData(null);
    onboardingForm.reset();
  };

  const cancelLinkAccount = () => {
    setPendingLinkEmail(null);
    setPendingGoogleIdToken(null);
  };

  return {
    showPassword,
    toggleShowPassword: () => setShowPassword((prev) => !prev),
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
  };
}
