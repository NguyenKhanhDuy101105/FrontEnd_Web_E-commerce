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

  useEffect(() => {
    if (!activeBranchId) return;

    const loadCheckoutItems = async () => {
      if (isBuyNow) {
        const storedItem = sessionStorage.getItem("buy_now_item");
        if (storedItem) {
          try {
            const parsed = JSON.parse(storedItem);
            if (initialCheckoutItemsRef.current.length === 0) {
              initialCheckoutItemsRef.current = [parsed];
            }
            setCartItems([parsed]);
            return;
          } catch (e) {
            console.error("Lỗi parse buy_now_item:", e);
          }
        }
      }

      setLoadingCart(true);
      try {
        const response = await axiosClient.get("/api/cart", {
          params: { branchId: activeBranchId },
        });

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
      } catch (error) {
        console.error("Lỗi khi tải giỏ hàng theo chi nhánh:", error);
        showToast.error("Không thể lấy thông tin giỏ hàng cho chi nhánh này!");
      } finally {
        setLoadingCart(false);
      }
    };

    loadCheckoutItems();
  }, [activeBranchId, selectedItemIds, migratedProductIds, isBuyNow]);

  const handleSelectBranch = useCallback(
    async (newBranch: BranchNearby | null) => {
      if (!newBranch) {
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

      if (sourceItems.length === 0) return;

      if (isBuyNow) {
        const buyNowItem = sourceItems[0] as ExtendedCartItem;
        const prodId = buyNowItem.productId || buyNowItem.id || "";
        const prodName =
          buyNowItem.productName ||
          buyNowItem.name ||
          buyNowItem.title ||
          "Sản phẩm";
        const qty = buyNowItem.quantity || 1;

        setLoadingCart(true);
        try {
          await cartService.updateItemQuantity({
            branchId: newBranch.id,
            productId: prodId,
            quantity: qty,
          });
          setCartItems(sourceItems);
          showToast.success(
            `Đã chuyển đơn hàng sang giao từ ${newBranch.name}`,
          );
        } catch {
          const msg = `Sản phẩm "${prodName}" hiện đã hết hàng tại ${newBranch.name}. Vui lòng chọn chi nhánh khác!`;
          setCartItems([]);
          setBranchStockWarning(msg);
          showToast.error(msg);
        } finally {
          setLoadingCart(false);
        }
        return;
      }

      setLoadingCart(true);
      try {
        const existingRes = await axiosClient.get("/api/cart", {
          params: { branchId: newBranch.id },
        });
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
        console.error("Lỗi chuyển sản phẩm sang chi nhánh mới:", error);
        showToast.error(
          "Không thể đồng bộ giỏ hàng sang chi nhánh mới. Vui lòng thử lại!",
        );
      } finally {
        setLoadingCart(false);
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
