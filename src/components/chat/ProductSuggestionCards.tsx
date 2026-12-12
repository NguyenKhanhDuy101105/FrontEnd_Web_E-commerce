"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ShoppingCartIcon } from "@heroicons/react/24/outline";
import { ChatSuggestedProduct } from "@/src/services/customer/aiService";

interface ProductSuggestionCardsProps {
  products: ChatSuggestedProduct[];
  onAddToCart: (product: ChatSuggestedProduct) => void;
}

export default function ProductSuggestionCards({
  products,
  onAddToCart,
}: ProductSuggestionCardsProps) {
  const router = useRouter();

  if (!products || products.length === 0) return null;

  return (
    <div className="space-y-2 pt-1">
      {products.map((prod) => (
        <div
          key={prod.id}
          className="flex items-center justify-between gap-2.5 p-2 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:border-emerald-300 transition-colors"
        >
          <div
            onClick={() => router.push(`/products/${prod.id}`)}
            className="relative w-12 h-12 rounded-lg bg-white border border-slate-200/70 p-1 shrink-0 overflow-hidden cursor-pointer flex items-center justify-center"
          >
            <Image
              src={prod.imageUrl || "/images/Banner1.jpeg"}
              alt={prod.name}
              fill
              unoptimized
              className="object-contain rounded p-1"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p
                onClick={() => router.push(`/products/${prod.id}`)}
                className="font-bold text-slate-800 text-xs line-clamp-1 hover:text-emerald-600 cursor-pointer"
              >
                {prod.name}
              </p>
              {prod.badgeText && (
                <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-600 font-bold text-[9px] shrink-0">
                  {prod.badgeText}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <span className="font-black text-emerald-700 text-xs">
                {prod.displayPrice.toLocaleString("vi-VN")}đ
              </span>
              {prod.basePrice > prod.displayPrice && (
                <span className="text-[10px] text-slate-400 line-through">
                  {prod.basePrice.toLocaleString("vi-VN")}đ
                </span>
              )}
              {prod.unit && (
                <span className="text-[10px] text-slate-400">
                  / {prod.unit}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!prod.inStock}
            onClick={() => onAddToCart(prod)}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white disabled:text-slate-400 font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
          >
            <ShoppingCartIcon className="w-3.5 h-3.5" />
            <span>{prod.inStock ? "Thêm" : "Hết"}</span>
          </button>
        </div>
      ))}
    </div>
  );
}
