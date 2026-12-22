"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { HeartIcon, XMarkIcon } from "@heroicons/react/24/outline";
import ProductCard, { ProductProps } from "@/src/components/common/ProductCard";
import {
  wishlistService,
  WishlistItem,
} from "@/src/services/customer/wishlistService";
import { cartService } from "@/src/services/customer/cartService";
import { useBranch } from "@/src/context/BranchContext";
import { useWishlist } from "@/src/context/WishlistContext";
import { notifyCartUpdated } from "@/src/utils/cartEvent";
import { showToast } from "@/src/utils/toast";

const SORT_OPTIONS = [
  { key: "promo", label: "Khuyến mãi tốt nhất" },
  { key: "price_asc", label: "Giá tăng dần" },
  { key: "price_desc", label: "Giá giảm dần" },
  { key: "newest", label: "Sản phẩm mới nhất" },
  { key: "bestseller", label: "Sản phẩm bán chạy nhất" },
];

type FlexibleWishlistItem = WishlistItem & {
  id?: string | number | null;
  productId?: string | number | null;
  name?: string | null;
  title?: string | null;
  brandName?: string | null;
  categoryName?: string | null;
  imageUrl?: string | null;
  image?: string | null;
  displayPrice?: number | null;
  price?: number | null;
  basePrice?: number | null;
  originalPrice?: number | null;
  discountPercent?: number | null;
  unit?: string | null;
  stockQuantity?: number | null;
  product?: FlexibleWishlistItem | null;
};

export default function WishlistPage() {
  const { branchId } = useBranch();
  const { isWishlisted, refreshWishlist } = useWishlist();
  const [products, setProducts] = useState<ProductProps[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeSortKey, setActiveSortKey] = useState<string | null>(null);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState<boolean>(false);
  const [isClearingAll, setIsClearingAll] = useState<boolean>(false);

  useEffect(() => {
    const fetchWishlist = async () => {
      setLoading(true);
      try {
        const res = await wishlistService.getWishlist();
        if (res.status === "success" && Array.isArray(res.data)) {
          const mapped: ProductProps[] = res.data.map(
            (item: FlexibleWishlistItem) => {
              const p = item.product ?? item;
              const productIdStr = String(
                p.id ?? p.productId ?? item.productId ?? "",
              );
              const currentPrice = p.displayPrice ?? p.price ?? 0;

              return {
                id: productIdStr,
                slug: productIdStr,
                title: p.name ?? p.title ?? "",
                brand: p.brandName ?? p.categoryName ?? "URBANMART",
                image: p.imageUrl ?? p.image ?? "/images/Banner1.jpeg",
                price: currentPrice,
                originalPrice:
                  p.basePrice && p.basePrice > currentPrice
                    ? p.basePrice
                    : (p.originalPrice ?? undefined),
                discountPercent: p.discountPercent || undefined,
                unit: p.unit ?? "Cái",
                stockQuantity: p.stockQuantity ?? 1,
                isWishlisted: true,
                isLiked: true,
              };
            },
          );
          setProducts(mapped);

          refreshWishlist();
        } else {
          setProducts([]);
        }
      } catch (error) {
        console.error("Lỗi khi tải danh sách yêu thích:", error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchWishlist();
  }, [refreshWishlist]);

  const sortedProducts = useMemo(() => {
    if (!activeSortKey) return products;

    const list = [...products];
    switch (activeSortKey) {
      case "promo":
        return list.sort(
          (a, b) => (b.discountPercent || 0) - (a.discountPercent || 0),
        );
      case "price_asc":
        return list.sort((a, b) => a.price - b.price);
      case "price_desc":
        return list.sort((a, b) => b.price - a.price);
      default:
        return list;
    }
  }, [products, activeSortKey]);

  const handleSortClick = (key: string) => {
    setActiveSortKey((prevKey) => (prevKey === key ? null : key));
  };

  const handleAddToCart = async (productId: string) => {
    if (!branchId) {
      showToast.error("Vui lòng chọn siêu thị trước khi thêm vào giỏ!");
      return;
    }

    try {
      const res = await cartService.addToCart({
        branchId,
        productId,
        quantity: 1,
      });

      if (res.status === "success") {
        showToast.success("Đã thêm sản phẩm vào giỏ hàng!");
        notifyCartUpdated();
      }
    } catch (error) {
      console.error("Lỗi khi thêm vào giỏ hàng:", error);
      showToast.error("Thêm vào giỏ hàng thất bại!");
    }
  };

  const handleToggleWishlist = (productId: string, liked: boolean) => {
    if (!liked) {
      setProducts((prev) =>
        prev.filter((item) => String(item.id) !== String(productId)),
      );
    }
  };

  const handleUnlikeAll = async () => {
    if (products.length === 0 || isClearingAll) return;

    setIsClearingAll(true);
    try {
      const serviceRecord = wishlistService as unknown as Record<
        string,
        ((...args: unknown[]) => Promise<unknown>) | undefined
      >;

      if (typeof serviceRecord.clearWishlist === "function") {
        await serviceRecord.clearWishlist();
      } else if (typeof serviceRecord.removeAll === "function") {
        await serviceRecord.removeAll();
      } else if (typeof serviceRecord.removeFromWishlist === "function") {
        await Promise.all(
          products.map((item) => serviceRecord.removeFromWishlist!(item.id)),
        );
      } else if (typeof serviceRecord.toggleWishlist === "function") {
        await Promise.all(
          products.map((item) => serviceRecord.toggleWishlist!(item.id)),
        );
      }

      setProducts([]);
      setIsConfirmClearOpen(false);
      await refreshWishlist();
      showToast.success("Đã bỏ thích tất cả sản phẩm!");
    } catch (error) {
      console.error("Lỗi khi bỏ thích tất cả sản phẩm:", error);
      showToast.error("Không thể bỏ thích tất cả sản phẩm. Vui lòng thử lại!");
    } finally {
      setIsClearingAll(false);
    }
  };

  return (
    <>
      <div className="w-full space-y-5">
        <div className="space-y-4 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Sản phẩm yêu thích
            </h1>

            {!loading && products.length > 0 && (
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                  {products.length} sản phẩm
                </span>

                <button
                  type="button"
                  onClick={() => setIsConfirmClearOpen(true)}
                  disabled={isClearingAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  <HeartIcon className="w-3.5 h-3.5" />
                  <span>Bỏ thích tất cả</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
            <span className="text-slate-500 font-medium shrink-0 pr-1">
              Sắp xếp theo
            </span>
            {SORT_OPTIONS.map((opt) => {
              const isActive = activeSortKey === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSortClick(opt.key)}
                  className={`px-3 py-1.5 rounded-lg border transition-all shrink-0 cursor-pointer ${
                    isActive
                      ? "border-blue-700 text-blue-900 bg-blue-50/60 font-bold"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-80 bg-slate-50 animate-pulse rounded-lg border border-slate-100 p-4"
              />
            ))}
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-slate-500 text-sm">
              Bạn chưa có sản phẩm nào trong danh sách yêu thích.
            </p>
            <Link
              href="/"
              className="inline-block px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition"
            >
              Khám phá sản phẩm
            </Link>
          </div>
        ) : (
          <div className="max-h-[72vh] overflow-y-auto overflow-x-hidden pr-2 scrollbar-thin scrollbar-thumb-slate-300 hover:scrollbar-thumb-slate-400 scrollbar-track-slate-100">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 pb-2">
              {sortedProducts.map((product, index) => (
                <ProductCard
                  key={product.id || `wishlist-item-${index}`}
                  {...product}
                  isWishlisted={isWishlisted(product.id) || true}
                  onAddToCart={handleAddToCart}
                  onToggleWishlist={handleToggleWishlist}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {isConfirmClearOpen && (
        <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl w-full max-w-sm shadow-lg border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
              <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                Bỏ thích tất cả sản phẩm
              </h3>
              <button
                type="button"
                onClick={() => setIsConfirmClearOpen(false)}
                disabled={isClearingAll}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer disabled:opacity-50"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
              Bạn có chắc muốn bỏ thích toàn bộ{" "}
              <strong className="text-slate-800">
                {products.length} sản phẩm
              </strong>{" "}
              khỏi danh sách yêu thích không?
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3 bg-slate-50 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsConfirmClearOpen(false)}
                disabled={isClearingAll}
                className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleUnlikeAll}
                disabled={isClearingAll}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {isClearingAll ? "Đang xử lý..." : "Xác nhận"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
