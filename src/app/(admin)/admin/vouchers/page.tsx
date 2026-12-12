"use client";

import { useEffect, useState, useCallback } from "react";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  TicketIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import {
  adminVoucherService,
  VoucherItem,
} from "@/src/services/admin/adminVoucherService";
import VoucherTable from "./components/VoucherTable";
import VoucherModal from "./components/VoucherModal";
import DeleteVoucherModal from "./components/DeleteVoucherModal";
import { showToast } from "@/src/utils/toast";

const PAGE_SIZE = 7;

export default function AdminVouchersPage() {
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [keyword, setKeyword] = useState<string>("");
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(
    undefined,
  );

  const [page, setPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalElements, setTotalElements] = useState<number>(0);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedVoucher, setSelectedVoucher] = useState<VoucherItem | null>(
    null,
  );

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [voucherToDelete, setVoucherToDelete] = useState<VoucherItem | null>(
    null,
  );
  const [deleting, setDeleting] = useState<boolean>(false);

  const fetchVouchers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminVoucherService.getVouchers({
        page,
        size: PAGE_SIZE,
        keyword: keyword.trim() || undefined,
        isActive: isActiveFilter,
      });

      if (res.status === "success" && res.data) {
        setVouchers(res.data.content || []);
        setTotalPages(res.data.totalPages || 0);
        setTotalElements(res.data.totalElements || 0);
      } else {
        setVouchers([]);
      }
    } catch (error) {
      console.error("Lỗi khi tải danh sách Voucher:", error);
      showToast.error("Không thể tải danh sách Voucher!");
      setVouchers([]);
    } finally {
      setLoading(false);
    }
  }, [page, keyword, isActiveFilter]);

  useEffect(() => {
    fetchVouchers();
  }, [fetchVouchers]);

  const handleRefresh = () => {
    fetchVouchers();
  };

  const handleCreateNew = () => {
    setSelectedVoucher(null);
    setIsModalOpen(true);
  };

  const handleEdit = (voucher: VoucherItem) => {
    setSelectedVoucher(voucher);
    setIsModalOpen(true);
  };

  const handleOpenDeleteModal = (voucher: VoucherItem) => {
    setVoucherToDelete(voucher);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!voucherToDelete) return;

    setDeleting(true);
    try {
      const res = await adminVoucherService.deleteVoucher(voucherToDelete.id);
      if (res.status === "success" || res.data) {
        showToast.success("Vô hiệu Voucher thành công!");
        setIsDeleteModalOpen(false);
        setVoucherToDelete(null);
        fetchVouchers();
      }
    } catch (error) {
      console.error("Lỗi khi vô hiệu Voucher:", error);
      showToast.error("Không thể vô hiệu Voucher này!");
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleActive = async (voucher: VoucherItem) => {
    try {
      const res = await adminVoucherService.updateVoucher(voucher.id, {
        code: voucher.code,
        title: voucher.title,
        description: voucher.description,
        discountType: voucher.discountType,
        discountValue: voucher.discountValue,
        maxDiscountAmount: voucher.maxDiscountAmount ?? undefined,
        minOrderAmount: voucher.minOrderAmount ?? undefined,
        startDate: voucher.startDate,
        endDate: voucher.endDate,
        usageLimit: voucher.usageLimit ?? undefined,
        userLimit: voucher.userLimit ?? undefined,
        conditions: voucher.conditions,
        isActive: !voucher.isActive,
      });

      if (res.status === "success" || res.data) {
        showToast.success(
          `Đã ${!voucher.isActive ? "kích hoạt" : "tạm dừng"} Voucher!`,
        );
        fetchVouchers();
      }
    } catch (error) {
      console.error("Lỗi khi đổi trạng thái Voucher:", error);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-slate-50 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <TicketIcon className="w-6 h-6 text-emerald-600" />
            Quản lý Voucher
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tạo mã giảm giá, cấu hình khuyến mãi và quản lý giới hạn sử dụng.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={handleRefresh}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs rounded-lg shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
          >
            <ArrowPathIcon
              className={`w-4 h-4 ${loading ? "animate-spin text-emerald-600" : ""}`}
            />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <PlusIcon className="w-4 h-4 stroke-[2.5]" />
            <span>Thêm Voucher mới</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm theo mã hoặc tên voucher..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
          />
          <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs text-slate-500 font-medium">
            Trạng thái:
          </span>
          <select
            value={
              isActiveFilter === undefined
                ? "ALL"
                : isActiveFilter
                  ? "ACTIVE"
                  : "INACTIVE"
            }
            onChange={(e) => {
              const val = e.target.value;
              setIsActiveFilter(
                val === "ALL" ? undefined : val === "ACTIVE" ? true : false,
              );
              setPage(0);
            }}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="ALL">Tất cả</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="INACTIVE">Đã tắt</option>
          </select>
        </div>
      </div>

      <VoucherTable
        vouchers={vouchers}
        loading={loading}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={(p) => setPage(p)}
        onEdit={handleEdit}
        onDelete={handleOpenDeleteModal}
        onToggleActive={handleToggleActive}
      />

      <VoucherModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchVouchers}
        voucherToEdit={selectedVoucher}
      />

      <DeleteVoucherModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setVoucherToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        voucherCode={voucherToDelete?.code}
        loading={deleting}
      />
    </div>
  );
}
