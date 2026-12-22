"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import {
  PencilSquareIcon,
  MapPinIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import SearchableSelect from "@/src/app/(customer)/account/address/components/SearchableSelect";
import LocationMapPicker from "@/src/app/(customer)/account/address/components/LocationMapPicker";
import { getCoordinatesFromAddress } from "@/src/utils/geocoding";
import { showToast } from "@/src/utils/toast";

interface Province {
  code: number;
  name: string;
}

interface Ward {
  code: number;
  name: string;
}

export interface OtherRecipientData {
  recipientName: string;
  recipientPhone: string;
  city: string;
  district: string;
  ward: string;
  line: string;
  lat?: number;
  lng?: number;
}

interface OtherRecipientFormProps {
  formData: OtherRecipientData;
  onChangeFormData: (data: OtherRecipientData) => void;
  onConfirmDeliveryAddress?: (
    confirmedData: OtherRecipientData,
  ) => Promise<void> | void;
  isConfirmingAddress?: boolean;
  isAddressConfirmed?: boolean;
}

interface FieldErrors {
  recipientName?: string;
  recipientPhone?: string;
  line?: string;
}

type AddressInputTab = "MANUAL" | "MAP";

const DEFAULT_COORDS = { lat: 21.028511, lng: 105.804817 };
const MAX_NAME_LENGTH = 50;
const PHONE_LENGTH = 10;
const MAX_LINE_LENGTH = 256;

function normalizeAdminText(str: string): string {
  return str
    .toLowerCase()
    .replace(
      /^(thành phố|tp\.?|tỉnh|quận|q\.?|huyện|h\.?|thị xã|tx\.?|phường|p\.?|xã|x\.?|thị trấn|tt\.?)\s+/i,
      "",
    )
    .trim();
}

function validateRecipientName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Vui lòng nhập tên người nhận.";
  }
  if (!/^[\p{L}\s]+$/u.test(trimmed)) {
    return "Tên người nhận chỉ được chứa chữ cái, không được nhập số hoặc ký tự đặc biệt.";
  }
  if (/\s{2,}/.test(value) || value.startsWith(" ")) {
    return "Tên người nhận không được chứa nhiều khoảng trắng liên tiếp.";
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return `Tên người nhận không được vượt quá ${MAX_NAME_LENGTH} ký tự.`;
  }
  return undefined;
}

function validateRecipientPhone(value: string): string | undefined {
  if (!value) {
    return "Vui lòng nhập số điện thoại người nhận.";
  }
  if (!/^\d+$/.test(value)) {
    return "Số điện thoại chỉ được phép nhập số.";
  }
  if (value.length !== PHONE_LENGTH) {
    return `Số điện thoại phải nhập đúng ${PHONE_LENGTH} chữ số.`;
  }
  return undefined;
}

function validateAddressLine(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Vui lòng nhập địa chỉ chi tiết.";
  }
  if (value.length > MAX_LINE_LENGTH) {
    return `Địa chỉ chi tiết không được vượt quá ${MAX_LINE_LENGTH} ký tự.`;
  }
  return undefined;
}

export default function OtherRecipientForm({
  formData,
  onChangeFormData,
  onConfirmDeliveryAddress,
  isConfirmingAddress = false,
  isAddressConfirmed = false,
}: OtherRecipientFormProps) {
  const [activeTab, setActiveTab] = useState<AddressInputTab>("MANUAL");
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loadingProvinces, setLoadingProvinces] = useState<boolean>(false);
  const [loadingWards, setLoadingWards] = useState<boolean>(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState<boolean>(false);
  const [hasPinnedOnMap, setHasPinnedOnMap] = useState<boolean>(
    typeof formData.lat === "number" && typeof formData.lng === "number",
  );
  const [errors, setErrors] = useState<FieldErrors>({});

  const formDataRef = useRef(formData);
  const onChangeFormDataRef = useRef(onChangeFormData);
  const pendingWardFromMapRef = useRef<string | undefined>(undefined);
  const loadedCityRef = useRef<string>("");

  useEffect(() => {
    formDataRef.current = formData;
    onChangeFormDataRef.current = onChangeFormData;
  }, [formData, onChangeFormData]);

  useEffect(() => {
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
  }, []);

  const fetchWardsByProvince = useCallback(
    async (cityName: string, provinceList: Province[]) => {
      if (!cityName) {
        setWards([]);
        loadedCityRef.current = "";
        return;
      }

      if (
        loadedCityRef.current === cityName &&
        pendingWardFromMapRef.current === undefined
      ) {
        return;
      }

      setLoadingWards(true);
      try {
        let foundProvince = provinceList.find((p) => p.name === cityName);

        if (!foundProvince) {
          const resProvinces = await axios.get<Province[]>(
            "https://provinces.open-api.vn/api/p/",
          );
          foundProvince = resProvinces.data.find((p) => p.name === cityName);
        }

        if (foundProvince) {
          const resDetail = await axios.get(
            `https://provinces.open-api.vn/api/p/${foundProvince.code}?depth=3`,
          );

          if (resDetail.data && resDetail.data.districts) {
            const allWards: Ward[] = resDetail.data.districts.flatMap(
              (district: { wards?: Ward[] }) => district.wards || [],
            );
            setWards(allWards);
            loadedCityRef.current = cityName;

            const autoMatchWard = pendingWardFromMapRef.current;
            pendingWardFromMapRef.current = undefined;

            if (autoMatchWard !== undefined) {
              const targetNorm =
                autoMatchWard === "__EMPTY__"
                  ? ""
                  : normalizeAdminText(autoMatchWard);
              const matched = targetNorm
                ? allWards.find(
                    (w) =>
                      normalizeAdminText(w.name) === targetNorm ||
                      normalizeAdminText(w.name).includes(targetNorm) ||
                      targetNorm.includes(normalizeAdminText(w.name)),
                  )
                : undefined;

              onChangeFormDataRef.current({
                ...formDataRef.current,
                city: cityName,
                district: "",
                ward: matched ? matched.name : "",
              });
            }
          } else {
            setWards([]);
          }
        }
      } catch (error) {
        console.error("Lỗi khi tải Phường/Xã:", error);
        setWards([]);
      } finally {
        setLoadingWards(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (formData.city) {
      fetchWardsByProvince(formData.city, provinces);
    } else {
      setWards([]);
      loadedCityRef.current = "";
    }
  }, [formData.city, provinces, fetchWardsByProvince]);

  const handleNameChange = (rawValue: string) => {
    const hasInvalidChar = /[^\p{L}\s]/u.test(rawValue);
    const hasSpamSpace = rawValue.startsWith(" ") || /\s{2,}/.test(rawValue);

    const sanitized = rawValue
      .replace(/[^\p{L}\s]/gu, "")
      .replace(/^\s+/, "")
      .replace(/\s{2,}/g, " ")
      .slice(0, MAX_NAME_LENGTH);

    onChangeFormData({
      ...formData,
      recipientName: sanitized,
    });

    if (hasInvalidChar) {
      setErrors((prev) => ({
        ...prev,
        recipientName:
          "Tên người nhận chỉ được nhập chữ cái, không được nhập số hoặc ký tự đặc biệt.",
      }));
    } else if (hasSpamSpace) {
      setErrors((prev) => ({
        ...prev,
        recipientName: "Không được nhập nhiều khoảng trắng liên tiếp.",
      }));
    } else if (rawValue.length > MAX_NAME_LENGTH) {
      setErrors((prev) => ({
        ...prev,
        recipientName: `Tên người nhận không được vượt quá ${MAX_NAME_LENGTH} ký tự.`,
      }));
    } else {
      setErrors((prev) => ({
        ...prev,
        recipientName: validateRecipientName(sanitized),
      }));
    }
  };

  const handlePhoneChange = (rawValue: string) => {
    const hasNonDigit = /\D/.test(rawValue);
    const digitsOnly = rawValue.replace(/\D/g, "").slice(0, PHONE_LENGTH);

    onChangeFormData({
      ...formData,
      recipientPhone: digitsOnly,
    });

    if (hasNonDigit) {
      setErrors((prev) => ({
        ...prev,
        recipientPhone: "Số điện thoại chỉ được phép nhập số.",
      }));
    } else if (rawValue.length > PHONE_LENGTH) {
      setErrors((prev) => ({
        ...prev,
        recipientPhone: `Số điện thoại chỉ được nhập đúng ${PHONE_LENGTH} chữ số.`,
      }));
    } else {
      setErrors((prev) => ({
        ...prev,
        recipientPhone: validateRecipientPhone(digitsOnly),
      }));
    }
  };

  const handleLineChange = (rawValue: string) => {
    setHasPinnedOnMap(false);
    const isOverLimit = rawValue.length > MAX_LINE_LENGTH;
    const clampedValue = rawValue.slice(0, MAX_LINE_LENGTH);

    onChangeFormData({
      ...formData,
      line: clampedValue,
      district: "",
      lat: undefined,
      lng: undefined,
    });

    if (isOverLimit) {
      setErrors((prev) => ({
        ...prev,
        line: `Địa chỉ chi tiết không được vượt quá ${MAX_LINE_LENGTH} ký tự.`,
      }));
    } else {
      setErrors((prev) => ({
        ...prev,
        line: validateAddressLine(clampedValue),
      }));
    }
  };

  const handleCityChange = (cityName: string) => {
    setHasPinnedOnMap(false);
    loadedCityRef.current = "";
    pendingWardFromMapRef.current = undefined;
    onChangeFormData({
      ...formData,
      city: cityName,
      district: "",
      ward: "",
      lat: undefined,
      lng: undefined,
    });
  };

  const handleWardChange = (wardName: string) => {
    setHasPinnedOnMap(false);
    onChangeFormData({
      ...formData,
      district: "",
      ward: wardName,
      lat: undefined,
      lng: undefined,
    });
  };

  const handleSelectMapLocation = async (lat: number, lng: number) => {
    setIsReverseGeocoding(true);
    setHasPinnedOnMap(true);

    onChangeFormData({
      ...formData,
      district: "",
      lat,
      lng,
    });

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

      const fallbackLine = (
        streetLine ||
        displayParts.slice(0, 2).join(", ") ||
        `Vị trí đã ghim (${lat.toFixed(5)}, ${lng.toFixed(5)})`
      ).slice(0, MAX_LINE_LENGTH);

      setErrors((prev) => ({
        ...prev,
        line: validateAddressLine(fallbackLine),
      }));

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
          if (matchedProvince.name === formData.city) {
            onChangeFormData({
              ...formData,
              city: matchedProvince.name,
              district: "",
              ward: matchedWardName,
              line: fallbackLine,
              lat,
              lng,
            });
          } else {
            pendingWardFromMapRef.current = rawWard || "__EMPTY__";
            onChangeFormData({
              ...formData,
              city: matchedProvince.name,
              district: "",
              ward: "",
              line: fallbackLine,
              lat,
              lng,
            });
          }
        } else {
          onChangeFormData({
            ...formData,
            district: "",
            ward: matchedWardName,
            line: fallbackLine,
            lat,
            lng,
          });
        }
      } else {
        onChangeFormData({
          ...formData,
          district: "",
          ward: matchedWardName,
          line: fallbackLine,
          lat,
          lng,
        });
      }
    } catch {
      const fallbackLine = `Vị trí đã ghim (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
      setErrors((prev) => ({
        ...prev,
        line: undefined,
      }));
      onChangeFormData({
        ...formData,
        district: "",
        ward: "",
        line: fallbackLine,
        lat,
        lng,
      });
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  const handleConfirmClick = async () => {
    const nameError = validateRecipientName(formData.recipientName);
    const phoneError = validateRecipientPhone(formData.recipientPhone);
    const lineError = validateAddressLine(formData.line);

    setErrors({
      recipientName: nameError,
      recipientPhone: phoneError,
      line: lineError,
    });

    if (nameError || phoneError || lineError) {
      showToast.error("Vui lòng kiểm tra lại các thông tin báo lỗi bên dưới!");
      return;
    }

    if (!formData.city?.trim()) {
      showToast.error("Vui lòng chọn Tỉnh/Thành phố trước khi xác nhận!");
      return;
    }

    if (!hasPinnedOnMap && activeTab === "MANUAL" && !formData.ward?.trim()) {
      showToast.error("Vui lòng chọn Phường/Xã trước khi xác nhận địa chỉ!");
      return;
    }

    let resolvedLat = formData.lat;
    let resolvedLng = formData.lng;

    if (
      !hasPinnedOnMap ||
      typeof resolvedLat !== "number" ||
      typeof resolvedLng !== "number"
    ) {
      const coords = await getCoordinatesFromAddress(
        formData.line.trim(),
        formData.ward?.trim() || "",
        "",
        formData.city.trim(),
      );
      resolvedLat = coords.lat ?? DEFAULT_COORDS.lat;
      resolvedLng = coords.lng ?? DEFAULT_COORDS.lng;
    }

    const updatedData: OtherRecipientData = {
      ...formData,
      recipientName: formData.recipientName.trim(),
      recipientPhone: formData.recipientPhone.trim(),
      line: formData.line.trim(),
      district: "",
      lat: resolvedLat,
      lng: resolvedLng,
    };

    onChangeFormData(updatedData);
    if (onConfirmDeliveryAddress) {
      await onConfirmDeliveryAddress(updatedData);
    }
  };

  const currentLat = formData.lat ?? DEFAULT_COORDS.lat;
  const currentLng = formData.lng ?? DEFAULT_COORDS.lng;
  const isWardOptional = activeTab === "MAP" || hasPinnedOnMap;

  return (
    <div className="bg-slate-50/80 rounded-lg p-4 border border-slate-200/80 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-800">
          Thông tin người nhận hàng mới
        </h3>

        <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setActiveTab("MANUAL")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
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
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Tên người nhận <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={formData.recipientName}
            onChange={(e) => handleNameChange(e.target.value)}
            onBlur={() =>
              setErrors((prev) => ({
                ...prev,
                recipientName: validateRecipientName(formData.recipientName),
              }))
            }
            maxLength={MAX_NAME_LENGTH}
            placeholder="Ví dụ: Nguyễn Văn A"
            className={`w-full p-2.5 bg-white border rounded-lg text-xs font-medium text-slate-800 focus:outline-none transition ${
              errors.recipientName
                ? "border-rose-500 focus:border-rose-600"
                : "border-slate-200 focus:border-emerald-600"
            }`}
          />
          {errors.recipientName && (
            <p className="mt-1 text-[11px] font-medium text-rose-600 leading-snug">
              {errors.recipientName}
            </p>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Số điện thoại người nhận <span className="text-rose-500">*</span>
          </label>
          <input
            type="tel"
            inputMode="numeric"
            value={formData.recipientPhone}
            onChange={(e) => handlePhoneChange(e.target.value)}
            onBlur={() =>
              setErrors((prev) => ({
                ...prev,
                recipientPhone: validateRecipientPhone(formData.recipientPhone),
              }))
            }
            maxLength={PHONE_LENGTH}
            placeholder="Ví dụ: 0987654321"
            className={`w-full p-2.5 bg-white border rounded-lg text-xs font-medium text-slate-800 focus:outline-none transition ${
              errors.recipientPhone
                ? "border-rose-500 focus:border-rose-600"
                : "border-slate-200 focus:border-emerald-600"
            }`}
          />
          {errors.recipientPhone && (
            <p className="mt-1 text-[11px] font-medium text-rose-600 leading-snug">
              {errors.recipientPhone}
            </p>
          )}
        </div>
      </div>

      {activeTab === "MAP" && (
        <div className="p-3 rounded-lg bg-white border border-slate-200/90 space-y-2">
          <LocationMapPicker
            lat={currentLat}
            lng={currentLng}
            onSelectLocation={handleSelectMapLocation}
          />
          {isReverseGeocoding && (
            <p className="text-[11px] text-emerald-700 font-medium">
              Đang tự động nhận diện địa chỉ từ tọa độ...
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SearchableSelect
          label="Tỉnh/Thành phố"
          required
          options={provinces}
          value={formData.city}
          placeholder="-- Chọn Tỉnh/Thành phố --"
          searchPlaceholder="Nhập tên tỉnh/thành (VD: Hà Nội, Đà Nẵng...)"
          disabled={loadingProvinces}
          onChange={handleCityChange}
        />

        <SearchableSelect
          label="Phường/Xã"
          required={!isWardOptional}
          options={wards}
          value={formData.ward}
          placeholder={
            isWardOptional
              ? "-- Không bắt buộc khi chọn bản đồ --"
              : "-- Chọn Phường/Xã --"
          }
          searchPlaceholder="Nhập 1-2 từ (VD: Tây Tựu, Dịch Vọng...)"
          disabled={!formData.city || loadingWards}
          onChange={handleWardChange}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-[11px] font-bold text-slate-700">
            Địa chỉ chi tiết (Số nhà, tên đường...){" "}
            <span className="text-rose-500">*</span>
          </label>
          <span
            className={`text-[10px] font-medium ${
              formData.line.length >= MAX_LINE_LENGTH
                ? "text-rose-600"
                : "text-slate-400"
            }`}
          >
            {formData.line.length}/{MAX_LINE_LENGTH}
          </span>
        </div>
        <input
          type="text"
          value={formData.line}
          onChange={(e) => handleLineChange(e.target.value)}
          onBlur={() =>
            setErrors((prev) => ({
              ...prev,
              line: validateAddressLine(formData.line),
            }))
          }
          maxLength={MAX_LINE_LENGTH}
          placeholder="Ví dụ: Số 10 Nguyễn Trãi"
          className={`w-full p-2.5 bg-white border rounded-lg text-xs font-medium text-slate-800 focus:outline-none transition ${
            errors.line
              ? "border-rose-500 focus:border-rose-600"
              : "border-slate-200 focus:border-emerald-600"
          }`}
        />
        {errors.line && (
          <p className="mt-1 text-[11px] font-medium text-rose-600 leading-snug">
            {errors.line}
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
        {isAddressConfirmed ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
            <CheckCircleIcon className="w-4 h-4 shrink-0" />
            Đã xác nhận địa chỉ & cập nhật khoảng cách chi nhánh
          </span>
        ) : (
          <span className="text-[11px] text-slate-500">
            Nhấn xác nhận sau khi chọn hoặc nhập xong địa chỉ để tính khoảng
            cách giao hàng.
          </span>
        )}

        <button
          type="button"
          disabled={isReverseGeocoding || isConfirmingAddress}
          onClick={handleConfirmClick}
          className="px-4 py-2 bg-[#0d5c3a] hover:bg-[#094229] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-xs rounded-lg transition-all cursor-pointer shrink-0 flex items-center justify-center gap-1.5 shadow-2xs"
        >
          {isConfirmingAddress ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Đang tính khoảng cách...</span>
            </>
          ) : (
            <>
              <MapPinIcon className="w-4 h-4" />
              <span>Xác nhận địa chỉ giao</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
