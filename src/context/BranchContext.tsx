"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import Cookies from "js-cookie";
import { branchService, Branch } from "@/src/services/customer/branchService";
import { addressService } from "@/src/services/customer/addressService";
import { getCoordinatesFromAddress } from "@/src/utils/geocoding";
import { showToast } from "@/src/utils/toast";

interface BranchContextType {
  selectedBranch: Branch | null;
  setSelectedBranch: (branch: Branch) => void;
  branchId: string | null;
  refreshNearestBranch: () => Promise<void>;
  validateActiveBranch: (activeBranches?: Branch[]) => Branch | null;
}

const BranchContext = createContext<BranchContextType>({
  selectedBranch: null,
  setSelectedBranch: () => {},
  branchId: null,
  refreshNearestBranch: async () => {},
  validateActiveBranch: () => null,
});

const persistBranchToStorage = (branch: Branch) => {
  const serialized = JSON.stringify(branch);
  localStorage.setItem("selectedBranch", serialized);
  localStorage.setItem("selectedBranchId", branch.id);
  localStorage.setItem("currentBranch", serialized);
  localStorage.setItem("branchId", branch.id);
};

const clearBranchStorage = () => {
  localStorage.removeItem("selectedBranch");
  localStorage.removeItem("selectedBranchId");
  localStorage.removeItem("currentBranch");
  localStorage.removeItem("branchId");
};

const readStoredBranch = (): Branch | null => {
  if (typeof window === "undefined") return null;

  const raw =
    localStorage.getItem("currentBranch") ||
    localStorage.getItem("selectedBranch");

  if (!raw) return null;

  try {
    const parsed: Branch = JSON.parse(raw);
    return parsed?.id ? parsed : null;
  } catch (error) {
    console.error("Lỗi parse branch từ localStorage:", error);
    return null;
  }
};

const getCurrentUserRole = (): string => {
  if (typeof window === "undefined") return "CUSTOMER";
  try {
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser) as { role?: string };
      if (parsed?.role) return parsed.role.toUpperCase();
    }
  } catch {}
  return (Cookies.get("role") || "CUSTOMER").toUpperCase();
};

export const BranchProvider = ({ children }: { children: React.ReactNode }) => {
  const [selectedBranch, setSelectedBranchState] = useState<Branch | null>(
    null,
  );
  const selectedBranchRef = useRef<Branch | null>(null);

  useEffect(() => {
    selectedBranchRef.current = selectedBranch;
  }, [selectedBranch]);

  const setSelectedBranch = useCallback((branch: Branch) => {
    selectedBranchRef.current = branch;
    setSelectedBranchState(branch);
    persistBranchToStorage(branch);
  }, []);

  const fetchSortedActiveBranches = useCallback(async (): Promise<Branch[]> => {
    let latitude = 21.0537;
    let longitude = 105.7351;

    try {
      const token =
        localStorage.getItem("token") || localStorage.getItem("accessToken");

      if (token) {
        const defaultAddr = await addressService.getDefaultAddress();
        if (defaultAddr) {
          if (defaultAddr.lat && defaultAddr.lng) {
            latitude = defaultAddr.lat;
            longitude = defaultAddr.lng;
          } else {
            const coords = await getCoordinatesFromAddress(
              defaultAddr.line,
              defaultAddr.ward,
              defaultAddr.district,
              defaultAddr.city,
            );
            if (coords.lat && coords.lng) {
              latitude = coords.lat;
              longitude = coords.lng;
            }
          }
        }
      }
    } catch {}

    const res = await branchService.getNearbyBranches(latitude, longitude, 50);
    const list = (res?.data || []).filter(
      (b) => !b.status || b.status === "ACTIVE",
    );

    return [...list].sort(
      (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
    );
  }, []);

  const validateActiveBranch = useCallback(
    (providedBranches?: Branch[]): Branch | null => {
      const current = selectedBranchRef.current || readStoredBranch();
      const role = getCurrentUserRole();

      // Tài khoản nhân viên chi nhánh hoặc Admin luôn cố định theo chi nhánh được gán
      if (role === "BRANCH" || role === "ADMIN") {
        if (current) {
          setSelectedBranch(current);
        }
        return current;
      }

      if (!providedBranches) return current;

      if (providedBranches.length === 0) {
        selectedBranchRef.current = null;
        setSelectedBranchState(null);
        clearBranchStorage();
        return null;
      }

      if (current) {
        const matchedActive = providedBranches.find((b) => b.id === current.id);
        if (matchedActive) {
          setSelectedBranch(matchedActive);
          return matchedActive;
        }

        const nearest = providedBranches[0];
        setSelectedBranch(nearest);
        showToast.info(
          `Chi nhánh ${current.name} hiện tạm ngưng hoạt động. Hệ thống đã tự động chuyển sang ${nearest.name} gần bạn nhất.`,
        );
        return nearest;
      }

      const nearest = providedBranches[0];
      setSelectedBranch(nearest);
      return nearest;
    },
    [setSelectedBranch],
  );

  const autoSelectNearestBranch = useCallback(async () => {
    const role = getCurrentUserRole();
    const stored = readStoredBranch();

    // Không tự động dò chi nhánh gần nhất cho tài khoản BRANCH / ADMIN
    if (role === "BRANCH" || role === "ADMIN") {
      if (stored) {
        selectedBranchRef.current = stored;
        setSelectedBranchState(stored);
      }
      return;
    }

    try {
      const activeBranches = await fetchSortedActiveBranches();
      validateActiveBranch(activeBranches);
    } catch (error) {
      console.error("Lỗi tự động chọn chi nhánh gần nhất:", error);
    }
  }, [fetchSortedActiveBranches, validateActiveBranch]);

  useEffect(() => {
    const stored = readStoredBranch();
    if (stored) {
      selectedBranchRef.current = stored;
      setSelectedBranchState(stored);
    }

    void autoSelectNearestBranch();

    const handleBranchSync = () => {
      const latestStored = readStoredBranch();
      if (latestStored) {
        selectedBranchRef.current = latestStored;
        setSelectedBranchState(latestStored);
      }
      void autoSelectNearestBranch();
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        handleBranchSync();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("branch-updated", handleBranchSync);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("branch-updated", handleBranchSync);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [autoSelectNearestBranch]);

  return (
    <BranchContext.Provider
      value={{
        selectedBranch,
        setSelectedBranch,
        branchId: selectedBranch?.id || null,
        refreshNearestBranch: autoSelectNearestBranch,
        validateActiveBranch,
      }}
    >
      {children}
    </BranchContext.Provider>
  );
};

export const useBranch = () => useContext(BranchContext);
