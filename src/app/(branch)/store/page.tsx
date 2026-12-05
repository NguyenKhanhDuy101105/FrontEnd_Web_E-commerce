"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import {
  branchDashboardService,
  RevenueTodayData,
  OrdersTodayData,
  HourlyRevenueData,
  TopSellingProductItem,
  TopSellingPeriod,
} from "@/src/services/store/branchDashboardService";
import {
  branchInventoryService,
  InventorySummary,
  CategoryInventory,
} from "@/src/services/store/branchInventoryService";
import {
  branchOrderService,
  BranchOrderSummary,
} from "@/src/services/store/branchOrderService";
import {
  branchReviewService,
  BranchSummary,
} from "@/src/services/store/branchReviewService";
import { showToast } from "@/src/utils/toast";
import DashboardKpiCards from "./components/dashboard/DashboardKpiCards";
import BranchOperationsStrip from "./components/dashboard/BranchOperationsStrip";
import HourlyRevenueChart from "./components/dashboard/HourlyRevenueChart";
import TopSellingProductsCard from "./components/dashboard/TopSellingProductsCard";
import BranchActivitySection from "./components/dashboard/BranchActivitySection";

const getTodayIsoDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const resolveBranchId = (): string => {
  if (typeof window === "undefined") return "";
  const directId = localStorage.getItem("branchId");
  if (directId) return directId;

  try {
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      return parsed?.branchId || parsed?.branch?.id || "";
    }
  } catch {
    return "";
  }
  return "";
};

export default function BranchDashboardPage() {
  const [branchId, setBranchId] = useState<string>("");

  const [revenueData, setRevenueData] = useState<RevenueTodayData | null>(null);
  const [ordersData, setOrdersData] = useState<OrdersTodayData | null>(null);
  const [hourlyData, setHourlyData] = useState<HourlyRevenueData | null>(null);
  const [topProducts, setTopProducts] = useState<TopSellingProductItem[]>([]);

  const [inventorySummary, setInventorySummary] =
    useState<InventorySummary | null>(null);
  const [categoriesInventory, setCategoriesInventory] = useState<
    CategoryInventory[]
  >([]);
  const [recentOrders, setRecentOrders] = useState<BranchOrderSummary[]>([]);
  const [pendingOrdersCount, setPendingOrdersCount] = useState<number>(0);
  const [pendingRequestsCount, setPendingRequestsCount] = useState<number>(0);
  const [reviewSummary, setReviewSummary] = useState<BranchSummary | null>(
    null,
  );

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getTodayIsoDate(),
  );
  const [topPeriod, setTopPeriod] = useState<TopSellingPeriod>("TODAY");

  const [loadingKpi, setLoadingKpi] = useState<boolean>(true);
  const [loadingOperations, setLoadingOperations] = useState<boolean>(true);
  const [loadingHourly, setLoadingHourly] = useState<boolean>(true);
  const [loadingTopProducts, setLoadingTopProducts] = useState<boolean>(true);

  useEffect(() => {
    setBranchId(resolveBranchId());
  }, []);

  const fetchKpiData = useCallback(async (currentBranchId: string) => {
    if (!currentBranchId) return;
    try {
      setLoadingKpi(true);
      const [revenueRes, ordersRes] = await Promise.all([
        branchDashboardService.getRevenueToday(currentBranchId),
        branchDashboardService.getOrdersToday(currentBranchId),
      ]);
      setRevenueData(revenueRes?.data ?? null);
      setOrdersData(ordersRes?.data ?? null);
    } catch (error) {
      console.error("Lỗi tải thống kê tổng quan chi nhánh:", error);
      showToast.error("Không thể tải dữ liệu doanh thu và đơn hàng hôm nay!");
    } finally {
      setLoadingKpi(false);
    }
  }, []);

  const fetchOperationsData = useCallback(async (currentBranchId: string) => {
    if (!currentBranchId) return;
    try {
      setLoadingOperations(true);
      const [
        invSummaryRes,
        invCatRes,
        recentOrdersRes,
        pendingOrdersRes,
        invRequestsRes,
        reviewsRes,
      ] = await Promise.allSettled([
        branchInventoryService.getInventorySummary(currentBranchId),
        branchInventoryService.getInventoryCategories(currentBranchId),
        branchOrderService.getBranchOrders(currentBranchId, {
          page: 0,
          size: 5,
        }),
        branchOrderService.getBranchOrders(currentBranchId, {
          status: "PENDING",
          page: 0,
          size: 1,
        }),
        branchInventoryService.getInventoryRequests(currentBranchId, {
          page: 0,
          size: 20,
        }),
        branchReviewService.getBranchReviews({ page: 0, size: 1 }),
      ]);

      if (invSummaryRes.status === "fulfilled") {
        setInventorySummary(invSummaryRes.value?.data ?? null);
      }
      if (invCatRes.status === "fulfilled") {
        setCategoriesInventory(invCatRes.value?.data ?? []);
      }
      if (recentOrdersRes.status === "fulfilled") {
        setRecentOrders(recentOrdersRes.value?.data?.content ?? []);
      }
      if (pendingOrdersRes.status === "fulfilled") {
        setPendingOrdersCount(pendingOrdersRes.value?.data?.totalElements ?? 0);
      }
      if (invRequestsRes.status === "fulfilled") {
        const requests = invRequestsRes.value?.data?.content ?? [];
        const openCount = requests.filter((req) =>
          [
            "PENDING",
            "APPROVED",
            "PARTIALLY_APPROVED",
            "PARTIALLY_RECEIVED",
          ].includes(req.status),
        ).length;
        setPendingRequestsCount(openCount);
      }
      if (reviewsRes.status === "fulfilled") {
        setReviewSummary(reviewsRes.value?.data?.branchSummary ?? null);
      }
    } finally {
      setLoadingOperations(false);
    }
  }, []);

  const fetchHourlyRevenue = useCallback(
    async (currentBranchId: string, date: string) => {
      if (!currentBranchId) return;
      try {
        setLoadingHourly(true);
        const res = await branchDashboardService.getHourlyRevenue({
          branchId: currentBranchId,
          date,
        });
        setHourlyData(res?.data ?? null);
      } catch (error) {
        console.error("Lỗi tải doanh thu theo giờ:", error);
        showToast.error("Không thể tải biểu đồ doanh thu theo giờ!");
      } finally {
        setLoadingHourly(false);
      }
    },
    [],
  );

  const fetchTopProducts = useCallback(
    async (currentBranchId: string, period: TopSellingPeriod) => {
      if (!currentBranchId) return;
      try {
        setLoadingTopProducts(true);
        const res = await branchDashboardService.getTopSellingProducts({
          branchId: currentBranchId,
          limit: 5,
          period,
        });
        setTopProducts(res?.data ?? []);
      } catch (error) {
        console.error("Lỗi tải top sản phẩm bán chạy:", error);
        showToast.error("Không thể tải danh sách sản phẩm bán chạy!");
      } finally {
        setLoadingTopProducts(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!branchId) {
      setLoadingKpi(false);
      setLoadingOperations(false);
      return;
    }
    fetchKpiData(branchId);
    fetchOperationsData(branchId);
  }, [branchId, fetchKpiData, fetchOperationsData]);

  useEffect(() => {
    if (!branchId) {
      setLoadingHourly(false);
      return;
    }
    fetchHourlyRevenue(branchId, selectedDate);
  }, [branchId, selectedDate, fetchHourlyRevenue]);

  useEffect(() => {
    if (!branchId) {
      setLoadingTopProducts(false);
      return;
    }
    fetchTopProducts(branchId, topPeriod);
  }, [branchId, topPeriod, fetchTopProducts]);

  const handleRefreshAll = () => {
    if (!branchId) return;
    fetchKpiData(branchId);
    fetchOperationsData(branchId);
    fetchHourlyRevenue(branchId, selectedDate);
    fetchTopProducts(branchId, topPeriod);
  };

  const isRefreshing =
    loadingKpi || loadingOperations || loadingHourly || loadingTopProducts;

  return (
    <div className="p-4 sm:p-6 space-y-5 bg-slate-50 min-h-screen">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Tổng quan chi nhánh
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Theo dõi doanh thu, tình hình đơn hàng, tồn kho và chất lượng phục
            vụ theo thời gian thực
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefreshAll}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
        >
          <ArrowPathIcon
            className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
          />
          Làm mới dữ liệu
        </button>
      </div>

      <DashboardKpiCards
        revenueData={revenueData}
        ordersData={ordersData}
        loading={loadingKpi}
      />

      <BranchOperationsStrip
        inventorySummary={inventorySummary}
        pendingOrdersCount={pendingOrdersCount}
        pendingRequestsCount={pendingRequestsCount}
        reviewSummary={reviewSummary}
        loading={loadingOperations}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <HourlyRevenueChart
            data={hourlyData}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            loading={loadingHourly}
          />
        </div>

        <div className="lg:col-span-5">
          <TopSellingProductsCard
            products={topProducts}
            period={topPeriod}
            onPeriodChange={setTopPeriod}
            loading={loadingTopProducts}
          />
        </div>
      </div>

      <BranchActivitySection
        recentOrders={recentOrders}
        categoriesInventory={categoriesInventory}
        inventorySummary={inventorySummary}
        loading={loadingOperations}
      />
    </div>
  );
}
