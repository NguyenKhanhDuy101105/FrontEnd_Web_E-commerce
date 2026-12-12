"use client";

import React, { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  recipeService,
  RecipeSummaryItem,
  IngredientProductItem,
} from "@/src/services/customer/recipeService";
import { useCart } from "@/src/context/CartContext";

interface RecipeDetailModalProps {
  recipe: RecipeSummaryItem | null;
  branchId: string;
  onClose: () => void;
}

const FALLBACK_IMAGE = "/images/Banner1.jpeg";

const IngredientThumbnail = ({
  imageUrl,
  alt,
}: {
  imageUrl?: string | null;
  alt: string;
}) => {
  const getSafeSrc = (url?: string | null) => {
    if (!url || typeof url !== "string" || !url.trim()) return FALLBACK_IMAGE;
    const trimmed = url.trim();
    if (
      trimmed.startsWith("/") ||
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://")
    ) {
      return trimmed;
    }
    return `/${trimmed}`;
  };

  const [imgSrc, setImgSrc] = useState<string>(() => getSafeSrc(imageUrl));

  useEffect(() => {
    setImgSrc(getSafeSrc(imageUrl));
  }, [imageUrl]);

  const isExternal =
    imgSrc.startsWith("http://") || imgSrc.startsWith("https://");

  return (
    <Image
      src={imgSrc}
      alt={alt || "Nguyên liệu"}
      fill
      sizes="(max-width: 640px) 45vw, 200px"
      unoptimized={isExternal}
      onError={() => {
        if (imgSrc !== FALLBACK_IMAGE) {
          setImgSrc(FALLBACK_IMAGE);
        }
      }}
      className="object-cover group-hover:scale-105 transition-transform duration-200"
    />
  );
};

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({
  recipe,
  branchId,
  onClose,
}) => {
  const router = useRouter();
  const { addToCart } = useCart();
  const [ingredients, setIngredients] = useState<IngredientProductItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [addingToCart, setAddingToCart] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [cartSuccessMsg, setCartSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!recipe) return;

    const fetchIngredients = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await recipeService.getRecipeIngredients(recipe.id, {
          branchId,
        });

        const allItems = res.data.groups.flatMap((group) => group.items);
        setIngredients(allItems);
      } catch (err) {
        console.error("Lỗi khi lấy nguyên liệu:", err);
        setError("Không thể tải danh sách nguyên liệu của công thức.");
      } finally {
        setLoading(false);
      }
    };

    fetchIngredients();
  }, [recipe, branchId]);

  useEffect(() => {
    if (!recipe) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [recipe, onClose]);

  const availableIngredients = useMemo(
    () => ingredients.filter((item) => item.inStock),
    [ingredients],
  );

  const estimatedTotal = useMemo(
    () =>
      availableIngredients.reduce(
        (sum, item) => sum + item.price * (item.quantity || 1),
        0,
      ),
    [availableIngredients],
  );

  if (!recipe) return null;

  const recipeDescription = (recipe as { description?: string }).description;

  const handleProductClick = (productId: string) => {
    onClose();
    router.push(`/products/${productId}`);
  };

  const handleAddAllToCart = async () => {
    if (availableIngredients.length === 0) return;

    setAddingToCart(true);
    setCartSuccessMsg(null);
    setError(null);

    try {
      for (const item of availableIngredients) {
        await addToCart(item.productId, item.quantity || 1);
      }

      setCartSuccessMsg(
        `Đã thêm ${availableIngredients.length} sản phẩm còn hàng vào giỏ!`,
      );
      setTimeout(() => setCartSuccessMsg(null), 3000);
    } catch (err) {
      console.error("Lỗi khi thêm nguyên liệu vào giỏ:", err);
      setError("Có lỗi xảy ra khi thêm sản phẩm vào giỏ hàng.");
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col w-full max-w-3xl rounded-2xl bg-white shadow-xl max-h-[88vh] overflow-hidden"
      >
        {/* 1. Header cố định trên cùng */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-gray-100 bg-white">
          <h2 className="text-lg sm:text-xl font-bold text-gray-800 line-clamp-1">
            Công thức: {recipe.name}
          </h2>

          <button
            onClick={onClose}
            aria-label="Đóng"
            className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer p-1.5 rounded-full bg-gray-100 hover:bg-gray-200"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* 2. Vùng nội dung cuộn độc lập */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-6">
          {cartSuccessMsg && (
            <div className="rounded-xl bg-green-50 p-3 text-xs sm:text-sm font-medium text-green-700 border border-green-200">
              {cartSuccessMsg}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <h3 className="text-sm sm:text-base font-semibold text-gray-700">
                Nguyên liệu &amp; Sản phẩm
              </h3>
              {!loading && ingredients.length > 0 && (
                <span className="text-xs text-gray-500">
                  Còn hàng: {availableIngredients.length}/{ingredients.length}{" "}
                  món
                </span>
              )}
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs sm:text-sm text-gray-500">
                Đang tải danh sách nguyên liệu...
              </div>
            ) : error ? (
              <div className="py-4 text-center text-xs sm:text-sm text-red-500">
                {error}
              </div>
            ) : ingredients.length === 0 ? (
              <div className="py-4 text-center text-xs sm:text-sm text-gray-500">
                Không có thông tin nguyên liệu.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {ingredients.map((item) => (
                  <div
                    key={item.productId}
                    className="flex flex-col justify-between rounded-lg border border-gray-200 p-2.5 sm:p-3 relative bg-white hover:shadow-md transition-shadow cursor-pointer group"
                    onClick={() => handleProductClick(item.productId)}
                  >
                    <div>
                      <div className="relative mb-2 aspect-square w-full overflow-hidden rounded-lg bg-gray-50">
                        <IngredientThumbnail
                          imageUrl={item.imageUrl}
                          alt={item.name}
                        />
                        {!item.inStock && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-10">
                            <span className="rounded bg-black/70 px-1.5 py-0.5 text-[10px] sm:text-xs text-white font-medium">
                              Tạm hết hàng
                            </span>
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] sm:text-xs font-medium text-gray-800 line-clamp-2 mb-1 group-hover:text-green-600 transition-colors">
                        {item.name}
                      </p>

                      <p className="text-xs sm:text-sm font-bold text-green-700">
                        {item.price.toLocaleString("vi-VN")} đ
                      </p>
                    </div>

                    {item.hasSimilarProducts && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleProductClick(item.productId);
                        }}
                        className="mt-2 sm:mt-3 w-full rounded-lg border border-green-600 py-1 text-[10px] sm:text-xs text-green-600 hover:bg-green-50 transition-colors"
                      >
                        Chi tiết sản phẩm
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-gray-100 pt-4 sm:pt-5">
            <h3 className="text-sm sm:text-base font-semibold text-gray-700 mb-2 sm:mb-3">
              Hướng dẫn thực hiện
            </h3>
            <div className="text-xs sm:text-sm text-gray-700 leading-relaxed bg-gray-50 p-3 sm:p-4 rounded-lg">
              {recipeDescription && recipeDescription.trim() !== "" ? (
                <p className="whitespace-pre-line">{recipeDescription}</p>
              ) : (
                <p className="text-gray-500 italic">
                  Chưa có hướng dẫn chi tiết cho món ăn này.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 3. Footer cố định dưới đáy: Nút Thêm tất cả luôn hiển thị */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5 border-t border-gray-200 bg-gray-50/90">
          <div className="min-w-0">
            {!loading && availableIngredients.length > 0 ? (
              <>
                <p className="text-[11px] sm:text-xs text-gray-500">
                  Tạm tính ({availableIngredients.length} nguyên liệu còn hàng)
                </p>
                <p className="text-sm sm:text-base font-bold text-green-700">
                  {estimatedTotal.toLocaleString("vi-VN")} đ
                </p>
              </>
            ) : (
              <p className="text-xs text-gray-500">
                {loading
                  ? "Đang tính tạm tính..."
                  : "Không có nguyên liệu khả dụng"}
              </p>
            )}
          </div>

          <button
            onClick={handleAddAllToCart}
            disabled={
              loading || addingToCart || availableIngredients.length === 0
            }
            className="shrink-0 rounded-lg bg-green-700 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-green-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-xs"
          >
            {addingToCart
              ? "Đang thêm..."
              : `Thêm tất cả vào giỏ hàng${availableIngredients.length > 0 ? ` (${availableIngredients.length})` : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
};
