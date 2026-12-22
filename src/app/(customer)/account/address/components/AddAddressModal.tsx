"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import axios from "axios";
import Link from "next/link";
import {
  addressService,
  AddressItem,
} from "@/src/services/customer/addressService";
import { getCoordinatesFromAddress } from "@/src/utils/geocoding";
import SearchableSelect from "@/src/app/(customer)/account/address/components/SearchableSelect";
import LocationMapPicker from "@/src/app/(customer)/account/address/components/LocationMapPicker";
import {
  XMarkIcon,
  PencilSquareIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import { showToast } from "@/src/utils/toast";

interface Province {
  code: number;
  name: string;
}

interface Ward {
  code: number;
  name: string;
}

type AddressInputTab = "MANUAL" | "MAP";

const DEFAULT_COORDS = { lat: 21.0285, lng: 105.8542 };

const addressSchema = yup.object().shape({
  recipientName: yup.string().required("Vui lòng nhập họ tên người nhận"),
  phone: yup
    .string()
    .required("Vui lòng nhập số điện thoại")
    .matches(/(84|0[3|5|7|8|9])+([0-9]{8})\b/, "Số điện thoại không hợp lệ"),
  email: yup.string().email("Email không hợp lệ").optional(),
  city: yup.string().required("Vui lòng chọn Tỉnh/Thành phố"),
  ward: yup.string().when("$allowEmptyWard", {
    is: true,
    then: (schema) => schema.optional().default(""),
    otherwise: (schema) => schema.required("Vui lòng chọn Phường/Xã"),
  }),
  district: yup.string().optional(),
  line: yup.string().required("Vui lòng nhập địa chỉ cụ thể"),
  note: yup.string().optional(),
  isDefault: yup.boolean().default(false),
  acceptTerms: yup
    .boolean()
    .oneOf([true], "Bạn cần đồng ý với Chính sách bảo mật để lưu địa chỉ"),
});

type AddressFormData = yup.InferType<typeof addressSchema>;

interface AddressFormModalProps {
  isOpen: boolean;
  initialData?: AddressItem | null;
  onClose: () => void;
  onSuccess?: () => void;
}

function normalizeAdminText(str: string): string {
  return str
    .toLowerCase()
    .replace(
      /^(thành phố|tp\.?|tỉnh|quận|q\.?|huyện|h\.?|thị xã|tx\.?|phường|p\.?|xã|x\.?|thị trấn|tt\.?)\s+/i,
      "",
    )
    .trim();
}

export default function AddressFormModal({
  isOpen,
  initialData,
  onClose,
  onSuccess,
}: AddressFormModalProps) {
  const isEditMode = !!initialData;

  const [activeTab, setActiveTab] = useState<AddressInputTab>("MANUAL");
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loadingProvinces, setLoadingProvinces] = useState<boolean>(false);
  const [loadingWards, setLoadingWards] = useState<boolean>(false);

  const [pinnedCoords, setPinnedCoords] = useState<{
    lat: number;
    lng: number;
  }>({
    lat: initialData?.lat || DEFAULT_COORDS.lat,
    lng: initialData?.lng || DEFAULT_COORDS.lng,
  });
  const [hasUserPinned, setHasUserPinned] = useState<boolean>(
    Boolean(initialData?.lat && initialData?.lng),
  );
  const [isReverseGeocoding, setIsReverseGeocoding] = useState<boolean>(false);
  const [pendingWardFromMap, setPendingWardFromMap] = useState<string>("");

  const allowEmptyWard = activeTab === "MAP" || hasUserPinned;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormData>({
    resolver: yupResolver(addressSchema),
    context: { allowEmptyWard },
    values: initialData
      ? {
          recipientName: initialData.recipientName || "",
          phone: initialData.phone || "",
          city: initialData.city || "",
          ward: initialData.ward || "",
          district: initialData.district || "",
          line: initialData.line || "",
          isDefault: !!(initialData.default || initialData.isDefault),
          acceptTerms: true,
        }
      : {
          recipientName: "",
          phone: "",
          email: "",
          city: "",
          ward: "",
          district: "",
          line: "",
          note: "",
          isDefault: false,
          acceptTerms: false,
        },
  });

  const selectedCityName = watch("city");

  useEffect(() => {
    if (allowEmptyWard) {
      clearErrors("ward");
    }
  }, [allowEmptyWard, clearErrors]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab("MANUAL");
      setPinnedCoords({
        lat: initialData?.lat || DEFAULT_COORDS.lat,
        lng: initialData?.lng || DEFAULT_COORDS.lng,
      });
      setHasUserPinned(Boolean(initialData?.lat && initialData?.lng));
      setPendingWardFromMap("");
    }
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen) return;

    const fetchProvinces = async () => {
      setLoadingProvinces(true);
      try {
        const response = await axios.get<Province[]>(
          "https://provinces.open-api.vn/api/p/",
        );
        setProvinces(response.data);
      } catch (error) {
        console.error("Lỗi khi tải danh sách Tỉnh/Thành:", error);
      } finally {
        setLoadingProvinces(false);
      }
    };

    fetchProvinces();
  }, [isOpen]);

  const fetchWardsByProvince = useCallback(
    async (cityName: string, autoMatchWard?: string) => {
      if (!cityName) {
        setWards([]);
        return;
      }

      setLoadingWards(true);
      try {
        const resProvinces = await axios.get<Province[]>(
          "https://provinces.open-api.vn/api/p/",
        );
        const foundProvince = resProvinces.data.find(
          (p) => p.name === cityName,
        );

        if (foundProvince) {
          const resDetail = await axios.get(
            `https://provinces.open-api.vn/api/p/${foundProvince.code}?depth=3`,
          );

          if (resDetail.data && resDetail.data.districts) {
            const allWards: Ward[] = resDetail.data.districts.flatMap(
              (district: { wards?: Ward[] }) => district.wards || [],
            );
            setWards(allWards);

            if (autoMatchWard !== undefined) {
              const targetNorm = normalizeAdminText(autoMatchWard);
              const matched = targetNorm
                ? allWards.find(
                    (w) =>
                      normalizeAdminText(w.name) === targetNorm ||
                      normalizeAdminText(w.name).includes(targetNorm) ||
                      targetNorm.includes(normalizeAdminText(w.name)),
                  )
                : undefined;

              setValue("ward", matched ? matched.name : "", {
                shouldValidate: !allowEmptyWard,
              });
            }
          } else {
            setWards([]);
            if (autoMatchWard !== undefined) {
              setValue("ward", "");
            }
          }
        }
      } catch (error) {
        console.error("Lỗi khi tải Phường/Xã:", error);
        setWards([]);
      } finally {
        setLoadingWards(false);
      }
    },
    [setValue, allowEmptyWard],
  );

  useEffect(() => {
    if (selectedCityName) {
      fetchWardsByProvince(
        selectedCityName,
        pendingWardFromMap !== "" ? pendingWardFromMap : undefined,
      );
      if (pendingWardFromMap !== "") {
        setPendingWardFromMap("");
      }
    } else {
      setWards([]);
    }
  }, [selectedCityName, fetchWardsByProvince, pendingWardFromMap]);

  const handleSelectMapLocation = async (lat: number, lng: number) => {
    setPinnedCoords({ lat, lng });
    setHasUserPinned(true);
    setIsReverseGeocoding(true);
    clearErrors("ward");

    try {
      const res = await axios.get(
        "https://nominatim.openstreetmap.org/reverse",
        {
          params: {
            format: "jsonv2",
            lat,
            lon: lng,
            "accept-language": "vi",
          },
        },
      );

      const addr = res.data?.address || {};
      const rawCity = addr.city || addr.state || addr.province || "";
      const rawDistrict =
        addr.city_district || addr.district || addr.county || "";
      const rawWard =
        addr.suburb ||
        addr.quarter ||
        addr.village ||
        addr.town ||
        addr.hamlet ||
        "";

      const placeName =
        addr.amenity ||
        addr.school ||
        addr.hospital ||
        addr.building ||
        addr.shop ||
        "";
      const streetLine = [placeName, addr.house_number, addr.road]
        .filter(Boolean)
        .join(", ")
        .trim();

      const displayParts = (res.data?.display_name || "")
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);

      const fallbackLine =
        streetLine ||
        displayParts.slice(0, 2).join(", ") ||
        `Vị trí đã ghim (${lat.toFixed(5)}, ${lng.toFixed(5)})`;

      setValue("line", fallbackLine, { shouldValidate: true });
      setValue("district", rawDistrict || "");

      let matchedWardName = "";
      if (rawWard && wards.length > 0) {
        const targetNorm = normalizeAdminText(rawWard);
        const foundWard = wards.find(
          (w) =>
            normalizeAdminText(w.name) === targetNorm ||
            normalizeAdminText(w.name).includes(targetNorm) ||
            targetNorm.includes(normalizeAdminText(w.name)),
        );
        matchedWardName = foundWard ? foundWard.name : "";
      }

      if (rawCity && provinces.length > 0) {
        const cityNorm = normalizeAdminText(rawCity);
        const matchedProvince = provinces.find(
          (p) =>
            normalizeAdminText(p.name) === cityNorm ||
            normalizeAdminText(p.name).includes(cityNorm) ||
            cityNorm.includes(normalizeAdminText(p.name)),
        );

        if (matchedProvince) {
          if (matchedProvince.name === selectedCityName) {
            setValue("ward", matchedWardName, { shouldValidate: false });
          } else {
            setValue("ward", "");
            setPendingWardFromMap(rawWard || "__EMPTY__");
            setValue("city", matchedProvince.name, { shouldValidate: true });
          }
        } else {
          setValue("ward", matchedWardName, { shouldValidate: false });
        }
      } else {
        setValue("ward", matchedWardName, { shouldValidate: false });
      }
    } catch {
      setValue("ward", "", { shouldValidate: false });
      setValue(
        "line",
        `Vị trí đã ghim (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
        {
          shouldValidate: true,
        },
      );
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  if (!isOpen) return null;

  const handleCloseModal = () => {
    reset();
    onClose();
  };

  const onSubmit = async (data: AddressFormData) => {
    try {
      let finalLat = pinnedCoords.lat;
      let finalLng = pinnedCoords.lng;

      if (!hasUserPinned) {
        const coords = await getCoordinatesFromAddress(
          data.line,
          data.ward || "",
          data.district || "",
          data.city,
        );
        finalLat = coords.lat ?? initialData?.lat ?? DEFAULT_COORDS.lat;
        finalLng = coords.lng ?? initialData?.lng ?? DEFAULT_COORDS.lng;
      }

      const payload = {
        recipientName: data.recipientName,
        phone: data.phone,
        line: data.line,
        ward: data.ward || "",
        district: data.district || "",
        city: data.city,
        lat: finalLat,
        lng: finalLng,
        default: !!data.isDefault,
        isDefault: !!data.isDefault,
      };

      if (isEditMode && initialData) {
        await addressService.updateAddress(initialData.id, payload);
        showToast.success("Cập nhật địa chỉ thành công!");
      } else {
        await addressService.createAddress(payload);
        showToast.success("Thêm địa chỉ mới thành công!");
      }

      if (onSuccess) {
        await onSuccess();
      }

      reset();
      onClose();
    } catch (error) {
      console.error("Lỗi khi lưu địa chỉ:", error);
      let message = "Không thể lưu địa chỉ. Vui lòng thử lại!";
      if (axios.isAxiosError(error)) {
        message = error.response?.data?.message || message;
      }
      showToast.error(message);
    }
  };

  return (
    <div className="fixed inset-0 z-120 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
      <div className="w-full max-w-xl bg-white rounded-lg shadow-2xl overflow-hidden p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={handleCloseModal}
          className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
        >
          <XMarkIcon className="w-6 h-6" />
        </button>

        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-6">
          {isEditMode ? "Chỉnh sửa địa chỉ" : "Thông tin người nhận hàng"}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              <span className="text-red-500">*</span> Họ tên
            </label>
            <input
              type="text"
              {...register("recipientName")}
              placeholder="Vui lòng nhập tên người nhận"
              className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0d5c3a] transition-all text-slate-800 placeholder-slate-400"
            />
            {errors.recipientName && (
              <p className="text-xs text-red-500 mt-1">
                {errors.recipientName.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                <span className="text-red-500">*</span> Số điện thoại
              </label>
              <input
                type="tel"
                {...register("phone")}
                placeholder="Nhập số điện thoại"
                className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0d5c3a] transition-all text-slate-800 placeholder-slate-400"
              />
              {errors.phone && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                {...register("email")}
                placeholder="Nhập email của bạn"
                className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0d5c3a] transition-all text-slate-800 placeholder-slate-400"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h3 className="text-base font-bold text-slate-900">
                Địa chỉ nhận hàng
              </h3>

              <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200/80 self-start">
                <button
                  type="button"
                  onClick={() => setActiveTab("MANUAL")}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === "MANUAL"
                      ? "bg-white text-[#0d5c3a] shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <PencilSquareIcon className="w-3.5 h-3.5" />
                  <span>Nhập thủ công</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("MAP")}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === "MAP"
                      ? "bg-white text-[#0d5c3a] shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <MapPinIcon className="w-3.5 h-3.5" />
                  <span>Chọn vị trí</span>
                </button>
              </div>
            </div>

            {activeTab === "MAP" && (
              <div className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <LocationMapPicker
                  lat={pinnedCoords.lat}
                  lng={pinnedCoords.lng}
                  onSelectLocation={handleSelectMapLocation}
                />
                {isReverseGeocoding && (
                  <p className="text-[11px] text-emerald-700 font-medium">
                    Đang tự động nhận diện địa chỉ từ tọa độ...
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <Controller
                name="city"
                control={control}
                render={({ field }) => (
                  <SearchableSelect
                    label="Tỉnh/Thành phố"
                    required
                    options={provinces}
                    value={field.value}
                    placeholder="-- Chọn Tỉnh/Thành phố --"
                    searchPlaceholder="Nhập tên tỉnh/thành (VD: Hà Nội, Đà Nẵng...)"
                    disabled={loadingProvinces}
                    onChange={(val) => {
                      field.onChange(val);
                      setValue("ward", "");
                      setHasUserPinned(false);
                    }}
                    error={errors.city?.message}
                  />
                )}
              />

              <Controller
                name="ward"
                control={control}
                render={({ field }) => (
                  <SearchableSelect
                    label="Phường/Xã"
                    required={!allowEmptyWard}
                    options={wards}
                    value={field.value || ""}
                    placeholder={
                      allowEmptyWard
                        ? "-- Không bắt buộc khi chọn bản đồ --"
                        : "-- Chọn Phường/Xã --"
                    }
                    searchPlaceholder="Nhập 1-2 từ (VD: Tây Tựu, Dịch Vọng...)"
                    disabled={!selectedCityName || loadingWards}
                    onChange={(val) => {
                      field.onChange(val);
                    }}
                    error={allowEmptyWard ? undefined : errors.ward?.message}
                  />
                )}
              />
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                <span className="text-red-500">*</span> Địa chỉ cụ thể
              </label>
              <input
                type="text"
                {...register("line")}
                placeholder="Số nhà, ngõ, tên đường..."
                className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0d5c3a] transition-all text-slate-800 placeholder-slate-400"
              />
              {errors.line && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.line.message}
                </p>
              )}
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ghi chú
              </label>
              <input
                type="text"
                {...register("note")}
                placeholder="Ví dụ: Cổng màu xanh, nhà bên cạnh cây xăng"
                className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0d5c3a] transition-all text-slate-800 placeholder-slate-400"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 mb-4">
              <input
                type="checkbox"
                id="isDefault"
                {...register("isDefault")}
                className="w-4 h-4 text-[#0d5c3a] border-slate-300 rounded focus:ring-0 focus:outline-none cursor-pointer accent-[#0d5c3a]"
              />
              <label
                htmlFor="isDefault"
                className="text-xs font-medium text-slate-700 cursor-pointer select-none"
              >
                Đặt làm mặc định
              </label>
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-100">
              <div className="flex items-start space-x-2">
                <input
                  type="checkbox"
                  id="acceptTermsModal"
                  {...register("acceptTerms")}
                  className="mt-0.5 w-4 h-4 text-[#0d5c3a] border-slate-300 rounded focus:ring-0 focus:outline-none cursor-pointer shrink-0 accent-[#0d5c3a]"
                />
                <label
                  htmlFor="acceptTermsModal"
                  className="text-xs text-slate-600 leading-relaxed text-justify cursor-pointer select-none"
                >
                  Bằng việc đánh dấu vào ô này, Tôi xác nhận đã đọc và đồng ý
                  với{" "}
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
                <p className="text-xs text-red-500 font-medium pl-6">
                  {errors.acceptTerms.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={handleCloseModal}
              className="px-5 py-2.5 border border-slate-300 text-slate-700 font-semibold text-xs sm:text-sm rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-[#0d5c3a] hover:bg-[#094229] text-white font-bold text-xs sm:text-sm rounded-lg transition-all cursor-pointer disabled:opacity-70 flex items-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang xử lý tọa độ...</span>
                </>
              ) : isEditMode ? (
                "Cập nhật địa chỉ"
              ) : (
                "Lưu địa chỉ"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
