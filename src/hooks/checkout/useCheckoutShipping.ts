"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import axiosClient from "@/src/lib/axiosClient";
import { showToast } from "@/src/utils/toast";
import { calculateHaversineDistance } from "@/src/utils/distance";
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

  const fetchAndCalculateBranches = useCallback(
    async (currentAddress: Address | null) => {
      setLoadingBranch(true);
      try {
        const response = await axiosClient.get("/api/branches", {
          params: { page: 0, size: 50 },
        });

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
              currentAddress?.lat && currentAddress?.lng && b.lat && b.lng
                ? calculateHaversineDistance(
                    currentAddress.lat,
                    currentAddress.lng,
                    b.lat,
                    b.lng,
                  )
                : 2.5;

            return {
              id: b.id,
              name: b.name,
              address: b.address,
              phone: b.phone || "",
              distanceKm: distance,
            };
          });

          setBranchHoursMap((prev) => ({ ...prev, ...hoursLookup }));
          branchesWithDistance.sort((a, b) => a.distanceKm - b.distanceKm);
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
    },
    [preferredContextBranchId],
  );

  useEffect(() => {
    fetchAndCalculateBranches(selectedAddress);
  }, [selectedAddress, fetchAndCalculateBranches]);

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
