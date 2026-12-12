"use client";

import React, { useState, useEffect, useCallback } from "react";
import RecipeTable from "@/src/app/(admin)/admin/recipes/components/RecipeTable";
import RecipeModal from "@/src/app/(admin)/admin/recipes/components/RecipeModal";
import DeleteConfirmModal from "@/src/app/(admin)/admin/recipes/components/DeleteConfirmModal";
import {
  adminRecipeService,
  RecipeItem,
  RecipePayload,
  CategoryMonAn,
} from "@/src/services/admin/adminRecipeService";
import { adminAiService } from "@/src/services/admin/adminAiService";
import { showToast } from "@/src/utils/toast";

const PAGE_SIZE = 7;

export default function AdminRecipesPage() {
  const [recipes, setRecipes] = useState<RecipeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [isActive, setIsActive] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<RecipeItem | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingRecipe, setDeletingRecipe] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const fetchRecipes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminRecipeService.getRecipes({
        keyword: keyword || undefined,
        categoryMonAn: (category as CategoryMonAn) || undefined,
        isActive: isActive !== "" ? isActive === "true" : undefined,
        page,
        size: PAGE_SIZE,
      });

      if (res.data) {
        const list = res.data.content || [];
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);

        const enrichedList = await Promise.all(
          list.map(async (item) => {
            if (typeof item.totalIngredients === "number") {
              return item;
            }
            if (
              Array.isArray(item.ingredients) &&
              item.ingredients.length > 0
            ) {
              return {
                ...item,
                totalIngredients: item.ingredients.length,
              };
            }
            try {
              const detailRes = await adminRecipeService.getRecipeById(item.id);
              const detail = detailRes?.data;
              return {
                ...item,
                ingredients: detail?.ingredients ?? [],
                totalIngredients:
                  detail?.totalIngredients ?? detail?.ingredients?.length ?? 0,
              };
            } catch {
              return {
                ...item,
                totalIngredients: 0,
              };
            }
          }),
        );

        setRecipes(enrichedList);
      }
    } catch (error) {
      console.error("Lỗi tải danh sách công thức món ăn:", error);
    } finally {
      setLoading(false);
    }
  }, [keyword, category, isActive, page]);

  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);

  const syncAiRecipes = async () => {
    try {
      await adminAiService.reindexRecipes();
    } catch (error) {
      console.error("Lỗi đồng bộ lại dữ liệu AI:", error);
      showToast.error(
        "Đã cập nhật công thức nhưng đồng bộ dữ liệu AI thất bại!",
      );
    }
  };

  const handleOpenCreateModal = () => {
    setEditingRecipe(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (recipe: RecipeItem) => {
    setEditingRecipe(recipe);
    setIsModalOpen(true);
  };

  const handleOpenDeleteModal = (id: string, name: string) => {
    setDeletingRecipe({ id, name });
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (deletingRecipe) {
      try {
        await adminRecipeService.deleteRecipe(deletingRecipe.id);
        showToast.success(
          `Đã xóa công thức "${deletingRecipe.name}" thành công!`,
        );
        await syncAiRecipes();
        await fetchRecipes();
      } catch (error) {
        console.error("Lỗi xóa công thức món ăn:", error);
        showToast.error("Xóa công thức món ăn thất bại!");
      }
    }
  };

  const handleSubmitModal = async (payload: RecipePayload) => {
    try {
      if (editingRecipe) {
        await adminRecipeService.updateRecipe(editingRecipe.id, payload);
        showToast.success("Cập nhật công thức món ăn thành công!");
      } else {
        await adminRecipeService.createRecipe(payload);
        showToast.success("Tạo công thức món ăn mới thành công!");
      }
      await syncAiRecipes();
      await fetchRecipes();
    } catch (error) {
      console.error("Lỗi lưu công thức món ăn:", error);
      showToast.error(
        editingRecipe
          ? "Cập nhật công thức món ăn thất bại!"
          : "Tạo công thức món ăn mới thất bại!",
      );
      throw error;
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen text-slate-800 space-y-6">
      <RecipeTable
        recipes={recipes}
        loading={loading}
        keyword={keyword}
        category={category}
        isActive={isActive}
        page={page}
        pageSize={PAGE_SIZE}
        totalPages={totalPages}
        totalElements={totalElements}
        onKeywordChange={(val) => {
          setKeyword(val);
          setPage(0);
        }}
        onCategoryChange={(val) => {
          setCategory(val);
          setPage(0);
        }}
        onActiveChange={(val) => {
          setIsActive(val);
          setPage(0);
        }}
        onPageChange={(newPage) => setPage(newPage)}
        onRefresh={fetchRecipes}
        onOpenCreateModal={handleOpenCreateModal}
        onOpenEditModal={handleOpenEditModal}
        onDeleteRecipe={handleOpenDeleteModal}
      />

      <RecipeModal
        isOpen={isModalOpen}
        editingRecipe={editingRecipe}
        existingRecipes={recipes}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitModal}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        recipeName={deletingRecipe?.name || ""}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
