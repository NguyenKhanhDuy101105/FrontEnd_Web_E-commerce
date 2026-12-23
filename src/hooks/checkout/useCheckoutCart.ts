"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axiosClient from "@/src/lib/axiosClient";
import { showToast } from "@/src/utils/toast";
import { cartService } from "@/src/services/customer/cartService";
import { BranchNearby } from "@/src/app/(customer)/checkout/components/shipping/BranchAndNoteSelector";
import { CartItem } from "@/src/app/(customer)/checkout/components/order-summary/OrderSummarySection";
import { CartItemResponse } from "@/src/types/checkout";
import { useCart } from "@/src/context/CartContext";
import { useBranch } from "@/src/context/BranchContext";

type ExtendedCartItem = CartItemResponse &
  CartItem & {
    branchId?: string;
    stock?: number;
  };

interface UseCheckoutCartParams {
  isBuyNow: boolean;
  selectedBranch: BranchNearby | null;
  setSelectedBranchState: (branch: BranchNearby | null) => void;
}

const checkProductAvailableAtBranch = async (
  productId: string,
  branchId: string,
  desiredQty: number,
): Promise<boolean> => {
  try {
    const res = await axiosClient.get(`/api/products/${productId}`, {
      params: { branchId },
    });
    const prod = res.data?.data || res.data;
    if (!prod) return false;

    if (Array.isArray(prod.branchInventories)) {
      const inv = prod.branchInventories.find(
        (b: { branchId?: string; id?: string }) =>
          (b.branchId || b.id) === branchId,
      );
      if (!inv) return false;
      const available =
        inv.availableQuantity ?? inv.stockQuantity ?? inv.quantity ?? inv.stock;
      return typeof available === "number" ? available >= desiredQty : true;
    }

    const stock =
      prod.availableQuantity ??
      prod.stockQuantity ??
      prod.branchStock ??
      prod.stock ??
      prod.quantity;

    if (typeof stock === "number") {
      return stock >= desiredQty;
    }

    return prod.inStock !== false && prod.isAvailable !== false;
  } catch {
    return false;
  }
};

export function useCheckoutCart({
  isBuyNow,
  selectedBranch,
  setSelectedBranchState,
}: UseCheckoutCartParams) {
  const { refreshCart } = useCart();
  const { setSelectedBranch: setContextBranch } = useBranch();

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (isBuyNow && typeof window !== "undefined") {
      try {
        const storedItem = sessionStorage.getItem("buy_now_item");
        if (storedItem) return [JSON.parse(storedItem)];
      } catch (e) {
        console.error("Lỗi parse buy_now_item:", e);
      }
    }
    return [];
  });

  const initialCheckoutItemsRef = useRef<CartItem[]>([]);
  const switchVersionRef = useRef<number>(0);

  const [selectedItemIds, setSelectedItemIds] = useState<string[]>(() => {
    if (isBuyNow || typeof window === "undefined") return [];
    try {
      const savedIds = localStorage.getItem("checkout_selected_item_ids");
      if (savedIds) {
        const parsed = JSON.parse(savedIds);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error("Lỗi parse checkout item ids:", e);
    }
    return [];
  });

  const [migratedProductIds, setMigratedProductIds] = useState<string[]>([]);
  const [branchStockWarning, setBranchStockWarning] = useState<string | null>(
    null,
  );
  const [loadingCart, setLoadingCart] = useState<boolean>(false);

  const activeBranchId = selectedBranch?.id;
  const activeBranchName = selectedBranch?.name || "chi nhánh đã chọn";

  useEffect(() => {
    if (!activeBranchId) return;

    const currentVersion = ++switchVersionRef.current;

    const loadCheckoutItems = async () => {
      if (isBuyNow) {
        const storedItem = sessionStorage.getItem("buy_now_item");
        if (storedItem) {
          try {
            const parsed: ExtendedCartItem = JSON.parse(storedItem);
            if (initialCheckoutItemsRef.current.length === 0) {
              initialCheckoutItemsRef.current = [parsed];
            }

            const prodId = parsed.productId || parsed.id || "";
            const prodName =
              parsed.productName || parsed.name || parsed.title || "Sản phẩm";
            const desiredQty = parsed.quantity || 1;

            setLoadingCart(true);
            const hasStock = prodId
              ? await checkProductAvailableAtBranch(
                  prodId,
                  activeBranchId,
                  desiredQty,
                )
              : true;

            if (switchVersionRef.current !== currentVersion) return;

            if (hasStock) {
              setBranchStockWarning(null);
              setCartItems([parsed]);
            } else {
              setCartItems([]);
              setBranchStockWarning(
                `Sản phẩm "${prodName}" hiện đã hết hàng tại ${activeBranchName}. Vui lòng chọn chi nhánh khác!`,
              );
            }
            setLoadingCart(false);
            return;
          } catch (e) {
            console.error("Lỗi parse buy_now_item:", e);
            setLoadingCart(false);
          }
        }
      }

      setLoadingCart(true);
      try {
        const response = await axiosClient.get("/api/cart", {
          params: { branchId: activeBranchId },
        });

        if (switchVersionRef.current !== currentVersion) return;

        const data = response.data?.data || {};
        const items: ExtendedCartItem[] = (data.items || []).filter(
          (item: ExtendedCartItem) =>
            (!item.branchId || item.branchId === activeBranchId) &&
            (typeof item.stock !== "number" || item.stock > 0),
        );

        const filterIds =
          migratedProductIds.length > 0 ? migratedProductIds : selectedItemIds;

        const finalItems =
          filterIds.length > 0
            ? items.filter((item) => {
                const itemId = item.itemId || item.id || "";
                const productId = item.productId || "";
                return (
                  filterIds.includes(itemId) || filterIds.includes(productId)
                );
              })
            : items;

        if (
          initialCheckoutItemsRef.current.length === 0 &&
          finalItems.length > 0
        ) {
          initialCheckoutItemsRef.current = finalItems;
        }

        setCartItems(finalItems);
        if (finalItems.length > 0) {
          setBranchStockWarning(null);
        }
      } catch (error) {
        if (switchVersionRef.current !== currentVersion) return;
        console.error("Lỗi khi tải giỏ hàng theo chi nhánh:", error);
        showToast.error("Không thể lấy thông tin giỏ hàng cho chi nhánh này!");
      } finally {
        if (switchVersionRef.current === currentVersion) {
          setLoadingCart(false);
        }
      }
    };

    loadCheckoutItems();
  }, [
    activeBranchId,
    activeBranchName,
    selectedItemIds,
    migratedProductIds,
    isBuyNow,
  ]);

  const handleSelectBranch = useCallback(
    async (newBranch: BranchNearby | null) => {
      if (!newBranch) {
        setBranchStockWarning(null);
        setSelectedBranchState(null);
        return;
      }

      if (newBranch.id === selectedBranch?.id) return;

      const sourceItems =
        initialCheckoutItemsRef.current.length > 0
          ? initialCheckoutItemsRef.current
          : [...cartItems];

      setBranchStockWarning(null);
      setSelectedBranchState(newBranch);
      setContextBranch({
        id: newBranch.id,
        name: newBranch.name,
        address: newBranch.address,
        phone: newBranch.phone,
      } as Parameters<typeof setContextBranch>[0]);

      if (isBuyNow) {
        return;
      }

      if (sourceItems.length === 0) return;

      const currentVersion = ++switchVersionRef.current;
      setLoadingCart(true);

      try {
        const existingRes = await axiosClient.get("/api/cart", {
          params: { branchId: newBranch.id },
        });
        if (switchVersionRef.current !== currentVersion) return;

        const existingItems: ExtendedCartItem[] =
          existingRes.data?.data?.items || [];

        const validProductIds: string[] = [];
        const failedNames: string[] = [];

        for (const item of sourceItems) {
          const rawItem = item as ExtendedCartItem;
          const prodId = rawItem.productId || rawItem.id || "";
          const prodName =
            rawItem.productName || rawItem.name || rawItem.title || "Sản phẩm";
          const desiredQty = rawItem.quantity || 1;

          if (!prodId) continue;

          const matchedInBranch = existingItems.find(
            (ex) =>
              (ex.productId || ex.id) === prodId &&
              (!ex.branchId || ex.branchId === newBranch.id) &&
              (typeof ex.stock !== "number" || ex.stock >= desiredQty),
          );

          if (matchedInBranch) {
            validProductIds.push(prodId);
            continue;
          }

          try {
            await cartService.addToCart({
              branchId: newBranch.id,
              productId: prodId,
              quantity: desiredQty,
            });
            validProductIds.push(prodId);
          } catch {
            failedNames.push(prodName);
          }
        }

        const verifyRes = await axiosClient.get("/api/cart", {
          params: { branchId: newBranch.id },
        });
        if (switchVersionRef.current !== currentVersion) return;

        const verifiedItems: ExtendedCartItem[] = (
          verifyRes.data?.data?.items || []
        ).filter((item: ExtendedCartItem) => {
          const pid = item.productId || item.id || "";
          const belongsToBranch =
            !item.branchId || item.branchId === newBranch.id;
          const hasStock = typeof item.stock !== "number" || item.stock > 0;
          return belongsToBranch && hasStock && validProductIds.includes(pid);
        });

        const confirmedIds = verifiedItems.map(
          (item) => item.productId || item.id || "",
        );

        setMigratedProductIds(confirmedIds);
        setSelectedItemIds(confirmedIds);
        setCartItems(verifiedItems);

        if (confirmedIds.length > 0) {
          localStorage.setItem(
            "checkout_selected_item_ids",
            JSON.stringify(confirmedIds),
          );
        } else {
          localStorage.removeItem("checkout_selected_item_ids");
        }

        await refreshCart();

        if (verifiedItems.length === 0) {
          const allNames =
            failedNames.length > 0
              ? failedNames.join(", ")
              : sourceItems
                  .map((i) => {
                    const r = i as ExtendedCartItem;
                    return r.productName || r.name || r.title || "Sản phẩm";
                  })
                  .join(", ");
          const msg = `${newBranch.name} hiện tạm hết ${allNames}. Bạn vui lòng chọn chi nhánh khác nhé!`;
          setBranchStockWarning(msg);
          showToast.error(msg);
        } else if (failedNames.length > 0) {
          const msg = `${newBranch.name} hiện tạm hết ${failedNames.join(", ")} nên đã được loại khỏi đơn.`;
          setBranchStockWarning(msg);
          showToast.error(msg);
        } else {
          setBranchStockWarning(null);
          showToast.success(`Đã chuyển sang giao từ ${newBranch.name}`);
        }
      } catch (error) {
        if (switchVersionRef.current !== currentVersion) return;
        console.error("Lỗi chuyển sản phẩm sang chi nhánh mới:", error);
        showToast.error(
          "Không thể đồng bộ giỏ hàng sang chi nhánh mới. Vui lòng thử lại!",
        );
      } finally {
        if (switchVersionRef.current === currentVersion) {
          setLoadingCart(false);
        }
      }
    },
    [
      selectedBranch?.id,
      cartItems,
      setSelectedBranchState,
      setContextBranch,
      isBuyNow,
      refreshCart,
    ],
  );

  const subTotal = useMemo(() => {
    return cartItems.reduce((sum, item) => {
      const rawItem = item as CartItemResponse;
      const itemTotal =
        rawItem.subtotal ??
        (rawItem.unitPrice ?? rawItem.price ?? rawItem.basePrice ?? 0) *
          (rawItem.quantity || 1);
      return sum + itemTotal;
    }, 0);
  }, [cartItems]);

  return {
    cartItems,
    setCartItems,
    subTotal,
    loadingCart,
    branchStockWarning,
    setBranchStockWarning,
    handleSelectBranch,
  };
}
