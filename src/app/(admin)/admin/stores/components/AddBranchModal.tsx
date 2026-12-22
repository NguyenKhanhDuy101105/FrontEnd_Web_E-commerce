"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
  AdminBranchItem,
  SaveAdminBranchRequest,
} from "@/src/services/admin/adminBranchService";
import LocationMapPicker from "@/src/app/(customer)/account/address/components/LocationMapPicker";
import { showToast } from "@/src/utils/toast";
import {
  BuildingStorefrontIcon,
  MapPinIcon,
  ClockIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export interface BranchFormErrors {
  name?: string;
  address?: string;
  phone?: string;
  deliveryRadiusKm?: string;
  coordinates?: string;
  openingHours?: string;
}

interface AddBranchModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: AdminBranchItem | null;
  existingBranches?: AdminBranchItem[];
  onSave: (payload: SaveAdminBranchRequest) => Promise<void> | void;
  serverErrors?: BranchFormErrors;
}

const DEFAULT_COORDS = {
  lat: 21.02851,
  lng: 105.804817,
};

const DAYS_OF_WEEK = [
  { key: "mon", label: "Thứ 2" },
  { key: "tue", label: "Thứ 3" },
  { key: "wed", label: "Thứ 4" },
  { key: "thu", label: "Thứ 5" },
  { key: "fri", label: "Thứ 6" },
  { key: "sat", label: "Thứ 7" },
  { key: "sun", label: "Chủ nhật" },
] as const;

const DEFAULT_OPENING_HOURS: Record<string, string> = {
  mon: "07:00 - 22:00",
  tue: "07:00 - 22:00",
  wed: "07:00 - 22:00",
  thu: "07:00 - 22:00",
  fri: "07:00 - 22:00",
  sat: "07:30 - 22:30",
  sun: "07:30 - 22:30",
};

const normalizeCompareText = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[.,/-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const sanitizeBranchName = (value: string) =>
  value
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/^\s+/, "")
    .slice(0, 150);

const sanitizeBranchAddress = (value: string) =>
  value.replace(/^\s+/, "").slice(0, 255);

const sanitizePhone = (value: string) => value.replace(/\D/g, "").slice(0, 10);

const sanitizeDeliveryRadiusInput = (value: string): string => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  const parsed = parseInt(digits, 10);
  if (Number.isNaN(parsed) || parsed <= 0) return "";
  return String(Math.min(40, parsed));
};

const clampDeliveryRadius = (value: number): number => {
  if (!Number.isFinite(value) || value < 1) return 1;
  return Math.min(40, Math.round(value));
};

const parseTimeRange = (range?: string): { open: string; close: string } => {
  if (!range) return { open: "07:00", close: "22:00" };
  const parts = range.split("-").map((s) => s.trim());
  return {
    open: parts[0] || "07:00",
    close: parts[1] || "22:00",
  };
};

const buildInitialFormState = (
  initialData?: AdminBranchItem | null,
): SaveAdminBranchRequest => {
  if (initialData) {
    const mergedHours: Record<string, string> = { ...DEFAULT_OPENING_HOURS };
    if (initialData.openingHours) {
      for (const day of DAYS_OF_WEEK) {
        if (initialData.openingHours[day.key]) {
          mergedHours[day.key] = initialData.openingHours[day.key];
        }
      }
    }

    return {
      name: initialData.name.slice(0, 150),
      address: initialData.address.slice(0, 255),
      lat: Number.isFinite(Number(initialData.lat))
        ? Number(initialData.lat)
        : DEFAULT_COORDS.lat,
      lng: Number.isFinite(Number(initialData.lng))
        ? Number(initialData.lng)
        : DEFAULT_COORDS.lng,
      phone: sanitizePhone(initialData.phone),
      deliveryRadiusKm: clampDeliveryRadius(initialData.deliveryRadiusKm),
      isWarehouse: initialData.isWarehouse,
      openingHours: mergedHours,
      status: initialData.status,
    };
  }

  return {
    name: "",
    address: "",
    lat: DEFAULT_COORDS.lat,
    lng: DEFAULT_COORDS.lng,
    phone: "",
    deliveryRadiusKm: 5,
    isWarehouse: false,
    openingHours: { ...DEFAULT_OPENING_HOURS },
    status: "ACTIVE",
  };
};

export default function AddBranchModal({
  isOpen,
  onClose,
  initialData,
  existingBranches = [],
  onSave,
  serverErrors,
}: AddBranchModalProps) {
  const isNameComposingRef = useRef(false);
  const isAddressComposingRef = useRef(false);

  const [formData, setFormData] = useState<SaveAdminBranchRequest>(() =>
    buildInitialFormState(initialData),
  );
  const [radiusInput, setRadiusInput] = useState<string>(() =>
    String(clampDeliveryRadius(initialData?.deliveryRadiusKm ?? 5)),
  );
  const [showMapPicker, setShowMapPicker] = useState<boolean>(true);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState<boolean>(false);
  const [errors, setErrors] = useState<BranchFormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    const nextState = buildInitialFormState(initialData);
    setErrors({});
    setFormData(nextState);
    setRadiusInput(String(nextState.deliveryRadiusKm));
    setShowMapPicker(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData?.id, isOpen]);

  useEffect(() => {
    if (serverErrors && Object.keys(serverErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...serverErrors }));
    }
  }, [serverErrors]);

  if (!isOpen) return null;

  const getDuplicateNameError = (rawName: string): string | undefined => {
    const cleaned = sanitizeBranchName(rawName).trim().replace(/\s+/g, " ");
    if (!cleaned) return undefined;

    const normalizedName = normalizeCompareText(cleaned);
    const otherBranches = existingBranches.filter(
      (b) => !initialData || b.id !== initialData.id,
    );

    const duplicateBranch = otherBranches.find(
      (b) => normalizeCompareText(b.name) === normalizedName,
    );

    if (duplicateBranch) {
      return `Tên chi nhánh "${cleaned}" đã tồn tại. Vui lòng nhập tên khác.`;
    }
    return undefined;
  };

  const handleSelectMapLocation = async (lat: number, lng: number) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));

    setFormData((prev) => ({
      ...prev,
      lat: roundedLat,
      lng: roundedLng,
    }));

    if (errors.coordinates) {
      setErrors((prev) => ({ ...prev, coordinates: undefined }));
    }

    setIsReverseGeocoding(true);
    try {
      const res = await axios.get(
        "https://nominatim.openstreetmap.org/reverse",
        {
          params: {
            format: "jsonv2",
            lat: roundedLat,
            lon: roundedLng,
            "accept-language": "vi",
          },
        },
      );

      const addr = res.data?.address || {};
      const placeName =
        addr.amenity ||
        addr.school ||
        addr.hospital ||
        addr.building ||
        addr.shop ||
        "";
      const streetPart = [placeName, addr.house_number, addr.road]
        .filter(Boolean)
        .join(", ");
      const wardPart =
        addr.suburb ||
        addr.quarter ||
        addr.village ||
        addr.town ||
        addr.hamlet ||
        "";
      const districtPart =
        addr.city_district || addr.district || addr.county || "";
      const cityPart = addr.city || addr.state || addr.province || "";

      const structuredAddress = [streetPart, wardPart, districtPart, cityPart]
        .filter(Boolean)
        .join(", ");

      const fallbackDisplay = (res.data?.display_name || "")
        .split(",")
        .slice(0, 4)
        .map((s: string) => s.trim())
        .filter(Boolean)
        .join(", ");

      const resolvedAddress = sanitizeBranchAddress(
        structuredAddress || fallbackDisplay,
      )
        .trim()
        .replace(/\s+/g, " ");

      if (resolvedAddress) {
        setFormData((prev) => ({
          ...prev,
          lat: roundedLat,
          lng: roundedLng,
          address: resolvedAddress,
        }));
        if (errors.address) {
          setErrors((prev) => ({ ...prev, address: undefined }));
        }
      }
    } catch {
      // Giữ nguyên tọa độ đã ghim nếu reverse geocoding tạm thời gián đoạn
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  const handleDayTimeChange = (
    dayKey: string,
    field: "open" | "close",
    value: string,
  ) => {
    const currentRange = formData.openingHours?.[dayKey] || "07:00 - 22:00";
    const parsed = parseTimeRange(currentRange);
    const updated = {
      ...parsed,
      [field]: value,
    };

    setFormData((prev) => ({
      ...prev,
      openingHours: {
        ...(prev.openingHours || {}),
        [dayKey]: `${updated.open} - ${updated.close}`,
      },
    }));

    if (errors.openingHours) {
      setErrors((prev) => ({ ...prev, openingHours: undefined }));
    }
  };

  const handleApplyMondayToAll = () => {
    const mondayHours = formData.openingHours?.mon || "07:00 - 22:00";
    const updatedAll: Record<string, string> = {};
    for (const day of DAYS_OF_WEEK) {
      updatedAll[day.key] = mondayHours;
    }
    setFormData((prev) => ({
      ...prev,
      openingHours: updatedAll,
    }));
    showToast.success("Đã áp dụng khung giờ Thứ 2 cho cả tuần!");
  };

  const validateForm = (dataToCheck: SaveAdminBranchRequest): boolean => {
    const newErrors: BranchFormErrors = {};

    const trimmedName = dataToCheck.name.trim();
    const trimmedAddress = dataToCheck.address.trim();
    const trimmedPhone = dataToCheck.phone.trim();

    const normalizedName = normalizeCompareText(trimmedName);
    const normalizedAddress = normalizeCompareText(trimmedAddress);
    const currentLat = Number(dataToCheck.lat);
    const currentLng = Number(dataToCheck.lng);

    const otherBranches = existingBranches.filter(
      (b) => !initialData || b.id !== initialData.id,
    );

    if (!trimmedName) {
      newErrors.name = "Vui lòng nhập tên chi nhánh.";
    } else {
      const duplicateNameBranch = otherBranches.find(
        (b) => normalizeCompareText(b.name) === normalizedName,
      );
      if (duplicateNameBranch) {
        newErrors.name = `Tên chi nhánh "${trimmedName}" đã tồn tại. Vui lòng nhập tên khác.`;
      }
    }

    if (!trimmedAddress) {
      newErrors.address = "Vui lòng nhập địa chỉ chi tiết.";
    } else {
      const duplicateAddressBranch = otherBranches.find(
        (b) => normalizeCompareText(b.address) === normalizedAddress,
      );
      if (duplicateAddressBranch) {
        newErrors.address = `Địa chỉ này đã trùng với chi nhánh "${duplicateAddressBranch.name}".`;
      }
    }

    if (!trimmedPhone) {
      newErrors.phone = "Vui lòng nhập số điện thoại.";
    } else if (!/^\d{10}$/.test(trimmedPhone)) {
      newErrors.phone = "Số điện thoại phải gồm đúng 10 chữ số.";
    }

    if (
      !Number.isInteger(dataToCheck.deliveryRadiusKm) ||
      dataToCheck.deliveryRadiusKm < 1 ||
      dataToCheck.deliveryRadiusKm > 40
    ) {
      newErrors.deliveryRadiusKm =
        "Bán kính giao hàng phải là số nguyên từ 1 đến 40 km.";
    }

    if (!Number.isFinite(currentLat) || !Number.isFinite(currentLng)) {
      newErrors.coordinates = "Tọa độ không hợp lệ.";
    } else {
      const duplicateCoordBranch = otherBranches.find(
        (b) =>
          Math.abs(Number(b.lat) - currentLat) < 1e-6 &&
          Math.abs(Number(b.lng) - currentLng) < 1e-6,
      );
      if (duplicateCoordBranch) {
        newErrors.coordinates = `Tọa độ (${currentLat}, ${currentLng}) trùng với chi nhánh "${duplicateCoordBranch.name}".`;
      }
    }

    if (dataToCheck.openingHours) {
      for (const day of DAYS_OF_WEEK) {
        const { open, close } = parseTimeRange(
          dataToCheck.openingHours[day.key],
        );
        if (open >= close) {
          newErrors.openingHours = `Giờ đóng cửa của ${day.label} phải sau giờ mở cửa.`;
          break;
        }
      }
    }

    setErrors(newErrors);

    const firstError =
      newErrors.name ||
      newErrors.address ||
      newErrors.phone ||
      newErrors.deliveryRadiusKm ||
      newErrors.coordinates ||
      newErrors.openingHours;

    if (firstError) {
      showToast.error(firstError);
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedRadius = parseInt(radiusInput, 10);
    const validRadius =
      !radiusInput || Number.isNaN(parsedRadius)
        ? 0
        : clampDeliveryRadius(parsedRadius);

    const cleanedPayload: SaveAdminBranchRequest = {
      ...formData,
      name: sanitizeBranchName(formData.name).trim().replace(/\s+/g, " "),
      address: sanitizeBranchAddress(formData.address)
        .trim()
        .replace(/\s+/g, " "),
      phone: sanitizePhone(formData.phone),
      deliveryRadiusKm: validRadius,
    };

    setFormData(cleanedPayload);

    if (!validateForm(cleanedPayload)) {
      return;
    }

    await onSave(cleanedPayload);
  };

  const mapLat = Number.isFinite(Number(formData.lat))
    ? Number(formData.lat)
    : DEFAULT_COORDS.lat;
  const mapLng = Number.isFinite(Number(formData.lng))
    ? Number(formData.lng)
    : DEFAULT_COORDS.lng;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200/80 my-auto max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header cố định */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <BuildingStorefrontIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                {initialData ? "Chỉnh sửa chi nhánh" : "Thêm chi nhánh mới"}
              </h3>
              <p className="text-[11px] text-slate-500">
                Thiết lập thông tin vận hành, tọa độ và khung giờ mở cửa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 flex items-center justify-center transition-colors cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Nội dung cuộn mượt */}
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs"
        >
          {/* Nhóm 1: Thông tin chung */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-slate-700">
                  Tên chi nhánh <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  {formData.name.length}/150
                </span>
              </div>
              <input
                type="text"
                maxLength={150}
                value={formData.name}
                onCompositionStart={() => {
                  isNameComposingRef.current = true;
                }}
                onCompositionEnd={(e) => {
                  isNameComposingRef.current = false;
                  const sanitized = sanitizeBranchName(e.currentTarget.value);
                  setFormData((prev) => ({ ...prev, name: sanitized }));
                  setErrors((prev) => ({
                    ...prev,
                    name: getDuplicateNameError(sanitized),
                  }));
                }}
                onChange={(e) => {
                  const rawValue = e.target.value;
                  const nextValue = isNameComposingRef.current
                    ? rawValue.slice(0, 150)
                    : sanitizeBranchName(rawValue);
                  setFormData({ ...formData, name: nextValue });
                  setErrors((prev) => ({
                    ...prev,
                    name: isNameComposingRef.current
                      ? undefined
                      : getDuplicateNameError(nextValue),
                  }));
                }}
                onBlur={() => {
                  const cleanedName = sanitizeBranchName(formData.name)
                    .trim()
                    .replace(/\s+/g, " ");
                  setFormData((prev) => ({
                    ...prev,
                    name: cleanedName,
                  }));
                  if (!cleanedName) {
                    setErrors((prev) => ({
                      ...prev,
                      name: "Vui lòng nhập tên chi nhánh.",
                    }));
                  } else {
                    setErrors((prev) => ({
                      ...prev,
                      name: getDuplicateNameError(cleanedName),
                    }));
                  }
                }}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-hidden focus:ring-2 transition-all ${
                  errors.name
                    ? "border-rose-500 bg-rose-50/30 focus:ring-rose-500/20 focus:border-rose-600"
                    : "border-slate-200 focus:ring-emerald-500/20 focus:border-emerald-600"
                }`}
                placeholder="VD: UrbanMart Cầu Giấy"
              />
              {errors.name && (
                <p className="text-[11px] text-rose-600 mt-1 font-medium">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-slate-700">
                  Địa chỉ chi tiết <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  {formData.address.length}/255
                </span>
              </div>
              <input
                type="text"
                maxLength={255}
                value={formData.address}
                onCompositionStart={() => {
                  isAddressComposingRef.current = true;
                }}
                onCompositionEnd={(e) => {
                  isAddressComposingRef.current = false;
                  const sanitized = sanitizeBranchAddress(
                    e.currentTarget.value,
                  );
                  setFormData((prev) => ({ ...prev, address: sanitized }));
                }}
                onChange={(e) => {
                  const rawValue = e.target.value;
                  const nextValue = isAddressComposingRef.current
                    ? rawValue.slice(0, 255)
                    : sanitizeBranchAddress(rawValue);
                  setFormData({ ...formData, address: nextValue });
                  if (errors.address) {
                    setErrors({ ...errors, address: undefined });
                  }
                }}
                onBlur={() => {
                  const cleanedAddress = sanitizeBranchAddress(formData.address)
                    .trim()
                    .replace(/\s+/g, " ");
                  setFormData((prev) => ({
                    ...prev,
                    address: cleanedAddress,
                  }));
                  if (!cleanedAddress) {
                    setErrors((prev) => ({
                      ...prev,
                      address: "Vui lòng nhập địa chỉ chi tiết.",
                    }));
                  }
                }}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-hidden focus:ring-2 transition-all ${
                  errors.address
                    ? "border-rose-500 bg-rose-50/30 focus:ring-rose-500/20 focus:border-rose-600"
                    : "border-slate-200 focus:ring-emerald-500/20 focus:border-emerald-600"
                }`}
                placeholder="VD: 122 Đường Cầu Giấy, P. Quan Hoa, Cầu Giấy"
              />
              {errors.address && (
                <p className="text-[11px] text-rose-600 mt-1 font-medium">
                  {errors.address}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">
                    Số điện thoại <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {formData.phone.length}/10
                  </span>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={formData.phone}
                  onChange={(e) => {
                    const digitsOnly = sanitizePhone(e.target.value);
                    setFormData({ ...formData, phone: digitsOnly });
                    if (errors.phone) {
                      setErrors({ ...errors, phone: undefined });
                    }
                  }}
                  onBlur={() => {
                    if (!formData.phone.trim()) {
                      setErrors((prev) => ({
                        ...prev,
                        phone: "Vui lòng nhập số điện thoại.",
                      }));
                    } else if (!/^\d{10}$/.test(formData.phone)) {
                      setErrors((prev) => ({
                        ...prev,
                        phone: "Số điện thoại phải gồm đúng 10 chữ số.",
                      }));
                    }
                  }}
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-hidden focus:ring-2 transition-all ${
                    errors.phone
                      ? "border-rose-500 bg-rose-50/30 focus:ring-rose-500/20 focus:border-rose-600"
                      : "border-slate-200 focus:ring-emerald-500/20 focus:border-emerald-600"
                  }`}
                  placeholder="0243833999"
                />
                {errors.phone && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">
                    Bán kính giao hàng (km){" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Từ 1 - 40km
                  </span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={radiusInput}
                  onChange={(e) => {
                    const sanitized = sanitizeDeliveryRadiusInput(
                      e.target.value,
                    );
                    setRadiusInput(sanitized);
                    setFormData((prev) => ({
                      ...prev,
                      deliveryRadiusKm: sanitized ? Number(sanitized) : 0,
                    }));
                    if (errors.deliveryRadiusKm) {
                      setErrors((prev) => ({
                        ...prev,
                        deliveryRadiusKm: undefined,
                      }));
                    }
                  }}
                  onBlur={() => {
                    const parsed = parseInt(radiusInput, 10);
                    const clamped =
                      !radiusInput || Number.isNaN(parsed)
                        ? 1
                        : clampDeliveryRadius(parsed);
                    setRadiusInput(String(clamped));
                    setFormData((prev) => ({
                      ...prev,
                      deliveryRadiusKm: clamped,
                    }));
                    if (errors.deliveryRadiusKm) {
                      setErrors((prev) => ({
                        ...prev,
                        deliveryRadiusKm: undefined,
                      }));
                    }
                  }}
                  placeholder="1 - 40"
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-hidden focus:ring-2 transition-all ${
                    errors.deliveryRadiusKm
                      ? "border-rose-500 bg-rose-50/30 focus:ring-rose-500/20 focus:border-rose-600"
                      : "border-slate-200 focus:ring-emerald-500/20 focus:border-emerald-600"
                  }`}
                />
                {errors.deliveryRadiusKm && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">
                    {errors.deliveryRadiusKm}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Nhóm 2: Tọa độ & Chọn vị trí trên bản đồ (Pin Map) */}
          <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                <MapPinIcon className="w-4 h-4 text-emerald-600" />
                <span>Tọa độ định vị (GPS) & Bản đồ</span>
              </div>
              <button
                type="button"
                onClick={() => setShowMapPicker((prev) => !prev)}
                className="text-[11px] text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer"
              >
                {showMapPicker ? "Thu gọn bản đồ" : "Chọn trên bản đồ"}
              </button>
            </div>

            {showMapPicker && (
              <div className="p-2.5 rounded-lg bg-white border border-slate-200/90 space-y-1.5">
                <LocationMapPicker
                  lat={mapLat}
                  lng={mapLng}
                  onSelectLocation={handleSelectMapLocation}
                />
                {isReverseGeocoding && (
                  <p className="text-[11px] text-emerald-700 font-medium">
                    Đang tự động cập nhật địa chỉ từ vị trí đã ghim...
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Vĩ độ (Latitude)
                </label>
                <input
                  type="number"
                  step="any"
                  value={formData.lat}
                  onChange={(e) => {
                    setFormData({ ...formData, lat: Number(e.target.value) });
                    if (errors.coordinates)
                      setErrors({ ...errors, coordinates: undefined });
                  }}
                  className={`w-full px-3 py-1.5 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 ${
                    errors.coordinates
                      ? "border-rose-500 bg-rose-50/30"
                      : "border-slate-200"
                  }`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Kinh độ (Longitude)
                </label>
                <input
                  type="number"
                  step="any"
                  value={formData.lng}
                  onChange={(e) => {
                    setFormData({ ...formData, lng: Number(e.target.value) });
                    if (errors.coordinates)
                      setErrors({ ...errors, coordinates: undefined });
                  }}
                  className={`w-full px-3 py-1.5 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 ${
                    errors.coordinates
                      ? "border-rose-500 bg-rose-50/30"
                      : "border-slate-200"
                  }`}
                />
              </div>
            </div>
            {errors.coordinates && (
              <p className="text-[11px] text-rose-600 font-medium">
                {errors.coordinates}
              </p>
            )}
          </div>

          {/* Nhóm 3: Giờ hoạt động */}
          <div className="border border-slate-200/80 rounded-xl p-3 bg-slate-50/50 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                <ClockIcon className="w-4 h-4 text-emerald-600" />
                <span>Giờ hoạt động trong tuần</span>
              </div>
              <button
                type="button"
                onClick={handleApplyMondayToAll}
                className="text-[11px] text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer"
              >
                Áp dụng Thứ 2 cho cả tuần
              </button>
            </div>

            <div className="divide-y divide-slate-100 bg-white rounded-lg border border-slate-200/90 overflow-hidden">
              {DAYS_OF_WEEK.map((day) => {
                const { open, close } = parseTimeRange(
                  formData.openingHours?.[day.key],
                );
                return (
                  <div
                    key={day.key}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 hover:bg-slate-50/80 transition-colors"
                  >
                    <span className="font-semibold text-slate-700 text-xs w-20 shrink-0">
                      {day.label}
                    </span>
                    <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                      <input
                        type="time"
                        value={open}
                        onChange={(e) =>
                          handleDayTimeChange(day.key, "open", e.target.value)
                        }
                        className="text-xs px-2.5 py-1 bg-slate-50/70 border border-slate-200 rounded-md focus:bg-white focus:outline-hidden focus:border-emerald-600 min-w-28"
                      />
                      <span className="text-slate-400 font-medium">đến</span>
                      <input
                        type="time"
                        value={close}
                        onChange={(e) =>
                          handleDayTimeChange(day.key, "close", e.target.value)
                        }
                        className="text-xs px-2.5 py-1 bg-slate-50/70 border border-slate-200 rounded-md focus:bg-white focus:outline-hidden focus:border-emerald-600 min-w-28"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {errors.openingHours && (
              <p className="text-[11px] text-rose-600 font-medium">
                {errors.openingHours}
              </p>
            )}
          </div>

          {/* Nhóm 4: Trạng thái & Vai trò kho */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Trạng thái hoạt động
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 cursor-pointer"
              >
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="MAINTENANCE">Đang bảo trì / Kiểm kê</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 cursor-pointer font-semibold text-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={formData.isWarehouse}
                  onChange={(e) =>
                    setFormData({ ...formData, isWarehouse: e.target.checked })
                  }
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                />
                <span>Đặt làm Kho tổng</span>
              </label>
            </div>
          </div>

          {/* Footer nút hành động */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3.5 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isReverseGeocoding}
              className="px-5 py-2 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-800 disabled:opacity-60 shadow-xs transition-colors cursor-pointer"
            >
              {initialData ? "Cập nhật chi nhánh" : "Tạo chi nhánh"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
