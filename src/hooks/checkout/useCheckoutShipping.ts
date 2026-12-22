"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import axiosClient from "@/src/lib/axiosClient";
import { showToast } from "@/src/utils/toast";
import { calculateHaversineDistance } from "@/src/utils/distance";
import { getCoordinatesFromAddress } from "@/src/utils/geocoding";
import { BranchOpeningHours } from "@/src/services/customer/branchService";
import { Address } from "@/src/app/(customer)/checkout/components/shipping/AddressSelector";
import { BranchNearby } from "@/src/app/(customer)/checkout/components/shipping/BranchAndNoteSelector";
import { OtherRecipientData } from "@/src/app/(customer)/checkout/components/shipping/OtherRecipientForm";
import { BranchResponseItem } from "@/src/types/checkout";
import { useBranch } from "@/src/context/BranchContext";
import {
  calculateShippingFeeByPolicy,
  isNearOrOutsideClosingTime,
} from "./checkoutHelpers";

type BranchResponseWithHours = BranchResponseItem & {
  openingHours?: BranchOpeningHours;
};

export function useCheckoutShipping(subTotal: number) {
  const { selectedBranch: contextBranch } = useBranch();
  const preferredContextBranchId = contextBranch?.id;

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [nearbyBranches, setNearbyBranches] = useState<BranchNearby[]>([]);
  const [branchHoursMap, setBranchHoursMap] = useState<
    Record<string, BranchOpeningHours>
  >(() => {
    const initialMap: Record<string, BranchOpeningHours> = {};
    const ctxHours = (
      contextBranch as { openingHours?: BranchOpeningHours } | null
    )?.openingHours;
    if (contextBranch?.id && ctxHours) {
      initialMap[contextBranch.id] = ctxHours;
    }
    if (typeof window !== "undefined") {
      try {
        const saved =
          localStorage.getItem("currentBranch") ||
          localStorage.getItem("selectedBranch");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed?.id && parsed?.openingHours) {
            initialMap[parsed.id] = parsed.openingHours;
          }
        }
      } catch {}
    }
    return initialMap;
  });

  const [loadingAddress, setLoadingAddress] = useState<boolean>(true);
  const [loadingBranch, setLoadingBranch] = useState<boolean>(false);

  const [deliveryType, setDeliveryType] = useState<"DELIVERY" | "PICKUP">(
    "DELIVERY",
  );
  const [recipientMode, setRecipientMode] = useState<"SELF" | "OTHER">("SELF");

  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [otherRecipient, setOtherRecipient] = useState<OtherRecipientData>({
    recipientName: "",
    recipientPhone: "",
    city: "",
    district: "",
    ward: "",
    line: "",
  });

  const [deliveryDate, setDeliveryDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>("10-12");

  const [selectedBranch, setSelectedBranchState] =
    useState<BranchNearby | null>(() => {
      if (contextBranch) {
        return {
          id: contextBranch.id,
          name: contextBranch.name,
          address: contextBranch.address,
          phone: contextBranch.phone || "",
          distanceKm: 0,
        };
      }
      if (typeof window !== "undefined") {
        try {
          const saved = localStorage.getItem("selectedBranch");
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed?.id) {
              return {
                id: parsed.id,
                name: parsed.name,
                address: parsed.address,
                phone: parsed.phone || "",
                distanceKm: 0,
              };
            }
          }
        } catch {
          return null;
        }
      }
      return null;
    });

  useEffect(() => {
    const fetchAddresses = async () => {
      setLoadingAddress(true);
      try {
        const response = await axiosClient.get("/api/addresses");
        const list: Address[] = response.data?.data || response.data || [];
        setAddresses(list);

        if (list.length > 0) {
          const defaultAddr = list.find((a) => a.isDefault) || list[0];
          setSelectedAddress(defaultAddr);
        }
      } catch (error) {
        console.error("Lỗi khi tải danh sách địa chỉ:", error);
        showToast.error("Không thể tải danh sách địa chỉ giao hàng!");
      } finally {
        setLoadingAddress(false);
      }
    };

    fetchAddresses();
  }, []);

  const resolveActiveCoords = useCallback(async (): Promise<{
    lat: number;
    lng: number;
  } | null> => {
    if (recipientMode === "OTHER") {
      if (
        typeof otherRecipient.lat === "number" &&
        typeof otherRecipient.lng === "number"
      ) {
        return { lat: otherRecipient.lat, lng: otherRecipient.lng };
      }
      if (otherRecipient.line?.trim() && otherRecipient.city?.trim()) {
        const geocoded = await getCoordinatesFromAddress(
          otherRecipient.line.trim(),
          otherRecipient.ward?.trim() || "",
          otherRecipient.district?.trim() || "",
          otherRecipient.city.trim(),
        );
        if (
          typeof geocoded.lat === "number" &&
          typeof geocoded.lng === "number"
        ) {
          return { lat: geocoded.lat, lng: geocoded.lng };
        }
      }
      return null;
    }

    if (selectedAddress) {
      if (
        typeof selectedAddress.lat === "number" &&
        typeof selectedAddress.lng === "number" &&
        selectedAddress.lat !== 0 &&
        selectedAddress.lng !== 0
      ) {
        return { lat: selectedAddress.lat, lng: selectedAddress.lng };
      }

      const addrAny = selectedAddress as Address & {
        line?: string;
        street?: string;
        ward?: string;
        district?: string;
        city?: string;
        fullAddress?: string;
      };
      const lineStr =
        addrAny.line || addrAny.street || addrAny.fullAddress || "";
      if (lineStr) {
        const geocoded = await getCoordinatesFromAddress(
          lineStr,
          addrAny.ward || "",
          addrAny.district || "",
          addrAny.city || "",
        );
        if (
          typeof geocoded.lat === "number" &&
          typeof geocoded.lng === "number"
        ) {
          return { lat: geocoded.lat, lng: geocoded.lng };
        }
      }
    }

    return null;
  }, [
    recipientMode,
    otherRecipient.lat,
    otherRecipient.lng,
    otherRecipient.line,
    otherRecipient.ward,
    otherRecipient.district,
    otherRecipient.city,
    selectedAddress,
  ]);

  const fetchAndCalculateBranches = useCallback(async () => {
    setLoadingBranch(true);
    try {
      const [response, activeCoords] = await Promise.all([
        axiosClient.get("/api/branches", {
          params: { page: 0, size: 50 },
        }),
        resolveActiveCoords(),
      ]);

      const rawData = response.data?.data;
      const branchList: BranchResponseWithHours[] =
        rawData?.content || (Array.isArray(rawData) ? rawData : []);

      if (branchList.length > 0) {
        const hoursLookup: Record<string, BranchOpeningHours> = {};

        const branchesWithDistance: BranchNearby[] = branchList.map((b) => {
          if (b.openingHours) {
            hoursLookup[b.id] = b.openingHours;
          }

          const distance =
            activeCoords && b.lat && b.lng
              ? calculateHaversineDistance(
                  activeCoords.lat,
                  activeCoords.lng,
                  b.lat,
                  b.lng,
                )
              : 0;

          return {
            id: b.id,
            name: b.name,
            address: b.address,
            phone: b.phone || "",
            distanceKm: distance,
            lat: b.lat,
            lng: b.lng,
          };
        });

        setBranchHoursMap((prev) => ({ ...prev, ...hoursLookup }));
        branchesWithDistance.sort(
          (a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0),
        );
        setNearbyBranches(branchesWithDistance);

        let targetBranchId = preferredContextBranchId;
        if (!targetBranchId && typeof window !== "undefined") {
          try {
            const saved = localStorage.getItem("selectedBranch");
            if (saved) targetBranchId = JSON.parse(saved)?.id;
          } catch {
            targetBranchId = undefined;
          }
        }

        const matchedBranch = targetBranchId
          ? branchesWithDistance.find((b) => b.id === targetBranchId)
          : undefined;

        setSelectedBranchState(matchedBranch || branchesWithDistance[0]);
      } else {
        setNearbyBranches([]);
        setSelectedBranchState(null);
      }
    } catch (error) {
      console.error("Lỗi khi tải danh sách chi nhánh:", error);
      showToast.error("Không thể tải danh sách cơ sở giao hàng!");
    } finally {
      setLoadingBranch(false);
    }
  }, [preferredContextBranchId, resolveActiveCoords]);

  useEffect(() => {
    fetchAndCalculateBranches();
  }, [fetchAndCalculateBranches]);

  const branchOpeningHours = useMemo(() => {
    if (!selectedBranch?.id) return null;
    return branchHoursMap[selectedBranch.id] || null;
  }, [selectedBranch?.id, branchHoursMap]);

  const distanceKm = selectedBranch?.distanceKm || 0;
  const calculatedShippingFee = useMemo(
    () => calculateShippingFeeByPolicy(distanceKm, subTotal),
    [distanceKm, subTotal],
  );
  const shippingFee = deliveryType === "PICKUP" ? 0 : calculatedShippingFee;

  const isNextDayProcessing = useMemo(
    () => isNearOrOutsideClosingTime(branchOpeningHours, 15),
    [branchOpeningHours],
  );

  return {
    addresses,
    nearbyBranches,
    selectedBranch,
    setSelectedBranchState,
    branchOpeningHours,
    isNextDayProcessing,
    loadingAddress,
    loadingBranch,
    deliveryType,
    setDeliveryType,
    recipientMode,
    setRecipientMode,
    selectedAddress,
    setSelectedAddress,
    otherRecipient,
    setOtherRecipient,
    deliveryDate,
    setDeliveryDate,
    selectedTimeSlot,
    setSelectedTimeSlot,
    distanceKm,
    shippingFee,
  };
}
