"use client";

import React, { useMemo, useState } from "react";
import {
  User,
  UserRole,
  UserStatus,
} from "@/src/services/admin/adminAccountService";
import {
  PencilSquareIcon,
  LockClosedIcon,
  LockOpenIcon,
  ArrowsUpDownIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";

interface UserTableProps {
  users: User[];
  loading: boolean;
  restoringUserId?: string | null;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onRestore: (user: User) => void;
  currentPage?: number;
  pageSize?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

type SortField = "role" | "status" | null;
type SortDirection = "asc" | "desc";

const ROLE_PRIORITY: Record<string, number> = {
  ADMIN: 1,
  BRANCH: 2,
  CUSTOMER: 3,
};

const STATUS_PRIORITY: Record<string, number> = {
  ACTIVE: 1,
  LOCKED: 2,
};

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const getRoleBadge = (role: UserRole) => {
  switch (role) {
    case "ADMIN":
      return (
        <span className="px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-full text-[11px] font-bold inline-block whitespace-nowrap">
          Admin
        </span>
      );
    case "BRANCH":
      return (
        <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-[11px] font-bold inline-block whitespace-nowrap">
          Chi nhánh
        </span>
      );
    case "CUSTOMER":
    default:
      return (
        <span className="px-2.5 py-1 bg-slate-100 text-slate-700 border border-slate-200 rounded-full text-[11px] font-bold inline-block whitespace-nowrap">
          Khách hàng
        </span>
      );
  }
};

const getStatusBadge = (status: UserStatus) => {
  switch (status) {
    case "ACTIVE":
      return (
        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-bold inline-block whitespace-nowrap">
          Hoạt động
        </span>
      );
    case "LOCKED":
      return (
        <span className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-full text-[11px] font-bold inline-block whitespace-nowrap">
          Tạm khóa
        </span>
      );
    default:
      return (
        <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full text-[11px] font-bold inline-block whitespace-nowrap">
          {status}
        </span>
      );
  }
};

const buildPageNumbers = (
  current: number,
  totalPages: number,
): (number | "...")[] => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (current <= 3) {
    return [1, 2, 3, 4, "...", totalPages];
  }

  if (current >= totalPages - 2) {
    return [
      1,
      "...",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [1, "...", current - 1, current, current + 1, "...", totalPages];
};

export default function UserTable({
  users,
  loading,
  restoringUserId = null,
  onEdit,
  onDelete,
  onRestore,
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: UserTableProps) {
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [internalPage, setInternalPage] = useState<number>(1);
  const [internalPageSize, setInternalPageSize] = useState<number>(10);

  const isServerPaginated =
    typeof currentPage === "number" && typeof onPageChange === "function";

  const activePageSize = pageSize ?? internalPageSize;
  const resolvedTotalItems = totalItems ?? users.length;
  const totalPages = Math.max(
    1,
    Math.ceil(resolvedTotalItems / activePageSize),
  );
  const activePage = Math.min(
    Math.max(1, currentPage ?? internalPage),
    totalPages,
  );

  const handleToggleSort = (field: Exclude<SortField, null>) => {
    if (sortField !== field) {
      setSortField(field);
      setSortDirection("asc");
    } else if (sortDirection === "asc") {
      setSortDirection("desc");
    } else {
      setSortField(null);
      setSortDirection("asc");
    }
    if (!isServerPaginated) {
      setInternalPage(1);
    }
  };

  const sortedUsers = useMemo(() => {
    if (!sortField) return users;

    return [...users].sort((a, b) => {
      let compareResult = 0;

      if (sortField === "role") {
        const rankA = ROLE_PRIORITY[a.role] ?? 99;
        const rankB = ROLE_PRIORITY[b.role] ?? 99;
        compareResult = rankA - rankB;
      } else if (sortField === "status") {
        const rankA = STATUS_PRIORITY[a.status] ?? 99;
        const rankB = STATUS_PRIORITY[b.status] ?? 99;
        compareResult = rankA - rankB;
      }

      return sortDirection === "asc" ? compareResult : -compareResult;
    });
  }, [users, sortField, sortDirection]);

  const displayedUsers = useMemo(() => {
    if (isServerPaginated) return sortedUsers;
    const startIndex = (activePage - 1) * activePageSize;
    return sortedUsers.slice(startIndex, startIndex + activePageSize);
  }, [isServerPaginated, sortedUsers, activePage, activePageSize]);

  const handlePageSelect = (nextPage: number) => {
    const safePage = Math.min(Math.max(1, nextPage), totalPages);
    if (safePage === activePage) return;

    if (isServerPaginated) {
      onPageChange(safePage);
    } else {
      setInternalPage(safePage);
    }
  };

  const handlePageSizeSelect = (nextSize: number) => {
    if (onPageSizeChange) {
      onPageSizeChange(nextSize);
    } else {
      setInternalPageSize(nextSize);
      setInternalPage(1);
    }
  };

  const renderSortIcon = (field: Exclude<SortField, null>) => {
    if (sortField !== field) {
      return <ArrowsUpDownIcon className="w-3.5 h-3.5 text-slate-400" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUpIcon className="w-3.5 h-3.5 text-emerald-600" />
    ) : (
      <ArrowDownIcon className="w-3.5 h-3.5 text-emerald-600" />
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-slate-200/80 p-8 text-center text-xs text-slate-400 animate-pulse">
        Đang tải danh sách người dùng...
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-slate-200/80 p-12 text-center space-y-2">
        <p className="text-sm font-bold text-slate-700">
          Không tìm thấy người dùng nào
        </p>
        <p className="text-xs text-slate-400">
          Thử thay đổi bộ lọc hoặc thêm tài khoản mới.
        </p>
      </div>
    );
  }

  const startItem = (activePage - 1) * activePageSize + 1;
  const endItem = Math.min(activePage * activePageSize, resolvedTotalItems);
  const pageNumbers = buildPageNumbers(activePage, totalPages);

  return (
    <div className="bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Mobile View */}
      <div className="block lg:hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-600">
          <span>Sắp xếp theo:</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleSort("role")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border transition cursor-pointer ${
                sortField === "role"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-white text-slate-600 border-slate-200"
              }`}
            >
              <span>Vai trò</span>
              {renderSortIcon("role")}
            </button>
            <button
              type="button"
              onClick={() => handleToggleSort("status")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border transition cursor-pointer ${
                sortField === "status"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-white text-slate-600 border-slate-200"
              }`}
            >
              <span>Trạng thái</span>
              {renderSortIcon("status")}
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {displayedUsers.map((user) => {
            const isCustomer = user.role === "CUSTOMER";
            const isLocked = user.status === "LOCKED";
            const isRestoring = restoringUserId === user.id;

            return (
              <div key={user.id} className="p-4 space-y-3 bg-white text-xs">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div>
                    <div className="font-bold text-slate-800 text-sm">
                      {user.fullName}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      ID: {user.id.substring(0, 8)}...
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!isCustomer && (
                      <button
                        type="button"
                        onClick={() => onEdit(user)}
                        className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                        title="Chỉnh sửa"
                      >
                        <PencilSquareIcon className="w-4.5 h-4.5" />
                      </button>
                    )}
                    {isLocked ? (
                      <button
                        type="button"
                        disabled={isRestoring}
                        onClick={() => onRestore(user)}
                        className="p-1.5 text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 rounded-lg transition cursor-pointer"
                        title="Mở khóa tài khoản"
                      >
                        <LockOpenIcon
                          className={`w-4.5 h-4.5 ${isRestoring ? "animate-pulse" : ""}`}
                        />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDelete(user)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Khóa tài khoản"
                      >
                        <LockClosedIcon className="w-4.5 h-4.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-slate-50 p-2.5 rounded-lg space-y-1">
                  <div className="text-slate-700 font-medium truncate">
                    {user.email || "—"}
                  </div>
                  <div className="text-slate-500">{user.phone || "—"}</div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {getRoleBadge(user.role)}
                    {getStatusBadge(user.status)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {user.createdAt
                      ? new Date(user.createdAt).toLocaleDateString("vi-VN")
                      : "—"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Desktop View */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-600 font-bold uppercase tracking-wider">
              <th className="p-3.5 pl-5 whitespace-nowrap">Người dùng</th>
              <th className="p-3.5 whitespace-nowrap">Liên hệ</th>
              <th className="p-3.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleToggleSort("role")}
                  className="inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-slate-900 transition cursor-pointer select-none"
                  title="Sắp xếp theo vai trò"
                >
                  <span>Vai trò</span>
                  {renderSortIcon("role")}
                </button>
              </th>
              <th className="p-3.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleToggleSort("status")}
                  className="inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-slate-900 transition cursor-pointer select-none"
                  title="Sắp xếp theo trạng thái"
                >
                  <span>Trạng thái</span>
                  {renderSortIcon("status")}
                </button>
              </th>
              <th className="p-3.5 whitespace-nowrap">Ngày tạo</th>
              <th className="p-3.5 pr-5 text-right whitespace-nowrap">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {displayedUsers.map((user) => {
              const isCustomer = user.role === "CUSTOMER";
              const isLocked = user.status === "LOCKED";
              const isRestoring = restoringUserId === user.id;

              return (
                <tr
                  key={user.id}
                  className="hover:bg-slate-50/60 transition-colors"
                >
                  <td className="p-3.5 pl-5 whitespace-nowrap">
                    <div className="font-bold text-slate-800">
                      {user.fullName}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      ID: {user.id.substring(0, 8)}...
                    </div>
                  </td>
                  <td className="p-3.5 space-y-0.5">
                    <div className="text-slate-700 font-medium">
                      {user.email}
                    </div>
                    <div className="text-slate-400">{user.phone}</div>
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    {getRoleBadge(user.role)}
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    {getStatusBadge(user.status)}
                  </td>
                  <td className="p-3.5 text-slate-500 whitespace-nowrap">
                    {user.createdAt
                      ? new Date(user.createdAt).toLocaleDateString("vi-VN")
                      : "—"}
                  </td>
                  <td className="p-3.5 pr-5 text-right space-x-1 whitespace-nowrap">
                    {!isCustomer && (
                      <button
                        type="button"
                        onClick={() => onEdit(user)}
                        className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                        title="Chỉnh sửa"
                      >
                        <PencilSquareIcon className="w-4 h-4" />
                      </button>
                    )}

                    {isLocked ? (
                      <button
                        type="button"
                        disabled={isRestoring}
                        onClick={() => onRestore(user)}
                        className="p-1.5 text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 rounded-lg transition cursor-pointer"
                        title="Mở khóa tài khoản"
                      >
                        <LockOpenIcon
                          className={`w-4 h-4 ${isRestoring ? "animate-pulse" : ""}`}
                        />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDelete(user)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Khóa tài khoản"
                      >
                        <LockClosedIcon className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 text-slate-500">
          <span>
            Hiển thị{" "}
            <strong className="font-semibold text-slate-700">
              {startItem}–{endItem}
            </strong>{" "}
            trên{" "}
            <strong className="font-semibold text-slate-700">
              {resolvedTotalItems}
            </strong>{" "}
            tài khoản
          </span>

          <div className="flex items-center gap-1.5">
            <span className="hidden sm:inline text-slate-400">|</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={activePageSize}
              onChange={(e) => handlePageSizeSelect(Number(e.target.value))}
              className="px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600 cursor-pointer"
            >
              {PAGE_SIZE_OPTIONS.map((sizeOption) => (
                <option key={sizeOption} value={sizeOption}>
                  {sizeOption} / trang
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={activePage <= 1}
            onClick={() => handlePageSelect(activePage - 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            title="Trang trước"
          >
            <ChevronLeftIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Trước</span>
          </button>

          {pageNumbers.map((pageItem, idx) =>
            pageItem === "..." ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-2 py-1 text-slate-400 select-none"
              >
                ...
              </span>
            ) : (
              <button
                key={pageItem}
                type="button"
                onClick={() => handlePageSelect(pageItem)}
                className={`min-w-7 px-2.5 py-1.5 font-semibold rounded-md border transition cursor-pointer ${
                  activePage === pageItem
                    ? "bg-[#0d5c3a] text-white border-[#0d5c3a] shadow-2xs"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {pageItem}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={activePage >= totalPages}
            onClick={() => handlePageSelect(activePage + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            title="Trang sau"
          >
            <span className="hidden sm:inline">Sau</span>
            <ChevronRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
