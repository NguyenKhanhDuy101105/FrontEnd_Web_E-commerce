"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import adminDashboardService, {
  CategoryRevenueData,
  DashboardStatsData,
  RevenueChartData,
  TopBranchesData,
  TopProductsPageData,
} from "@/src/services/admin/adminDashboardService";
import { showToast } from "@/src/utils/toast";
import {
  exportDashboardToExcel,
  exportDashboardToPdf,
} from "@/src/utils/exportDashboardReport";
import DashboardHeader, {
  DashboardPeriodKey,
} from "./components/DashboardHeader";
import StatCards from "./components/StatCards";
import RevenueChart from "./components/RevenueChart";
import CategoryRevenue from "./components/CategoryRevenue";
import TopBranches from "./components/TopBranches";
import TopSellingProductsTable from "./components/TopSellingProductsTable";

const getCurrentMonthString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const formatISODate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const PERIOD_LABELS: Record<DashboardPeriodKey, string> = {
  TODAY: "Hôm nay",
  "7_DAYS": "7 ngày gần nhất",
  MONTH: "Theo tháng",
  QUARTER: "Theo quý",
};

export default function AdminDashboardPage() {
  const [periodKey, setPeriodKey] = useState<DashboardPeriodKey>("MONTH");
  const [selectedMonth, setSelectedMonth] = useState<string>(
    getCurrentMonthString(),
  );
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");

  const [stats, setStats] = useState<DashboardStatsData | null>(null);
  const [revenueChart, setRevenueChart] = useState<RevenueChartData | null>(
    null,
  );
  const [categoryRevenue, setCategoryRevenue] =
    useState<CategoryRevenueData | null>(null);
  const [topBranches, setTopBranches] = useState<TopBranchesData | null>(null);
  const [topProductsPage, setTopProductsPage] =
    useState<TopProductsPageData | null>(null);

  const [productCategoryId, setProductCategoryId] = useState<string>("");
  const [productPage, setProductPage] = useState<number>(0);
  const [productPageSize, setProductPageSize] = useState<number>(5);

  const [loadingOverview, setLoadingOverview] = useState<boolean>(true);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
  const [exportingFormat, setExportingFormat] = useState<string | null>(null);

  const dateRange = useMemo(() => {
    const today = new Date();
    if (periodKey === "TODAY") {
      const todayStr = formatISODate(today);
      return { fromDate: todayStr, toDate: todayStr, granularity: "DAY" };
    }
    if (periodKey === "7_DAYS") {
      const past = new Date(today);
      past.setDate(today.getDate() - 6);
      return {
        fromDate: formatISODate(past),
        toDate: formatISODate(today),
        granularity: "DAY",
      };
    }
    if (periodKey === "QUARTER") {
      const past = new Date(today);
      past.setMonth(today.getMonth() - 2, 1);
      return {
        fromDate: formatISODate(past),
        toDate: formatISODate(today),
        granularity: "MONTH",
      };
    }

    const [yearStr, monthStr] = (
      selectedMonth || getCurrentMonthString()
    ).split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    return {
      fromDate: formatISODate(firstDay),
      toDate: formatISODate(lastDay),
      granularity: "DAY",
    };
  }, [periodKey, selectedMonth]);

  const fetchOverviewData = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const branchParam = selectedBranchId || undefined;
      const monthParam = selectedMonth || undefined;

      const [statsRes, chartRes, catRes, branchesRes] = await Promise.all([
        adminDashboardService.getStats(),
        adminDashboardService.getRevenueChart({
          granularity: dateRange.granularity,
          fromDate: dateRange.fromDate,
          toDate: dateRange.toDate,
          branchId: branchParam,
        }),
        adminDashboardService.getCategoryRevenue({
          limit: 6,
          month: monthParam,
          branchId: branchParam,
        }),
        adminDashboardService.getTopBranches({
          limit: 5,
          month: monthParam,
          branchId: branchParam,
        }),
      ]);

      if (statsRes.status === "success") setStats(statsRes.data);
      if (chartRes.status === "success") setRevenueChart(chartRes.data);
      if (catRes.status === "success") setCategoryRevenue(catRes.data);
      if (branchesRes.status === "success") setTopBranches(branchesRes.data);
    } catch (error) {
      console.error(error);
      showToast.error("Không thể tải dữ liệu tổng quan hệ thống!");
    } finally {
      setLoadingOverview(false);
    }
  }, [selectedBranchId, selectedMonth, dateRange]);

  const fetchTopProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const res = await adminDashboardService.getTopProducts({
        categoryId: productCategoryId || undefined,
        page: productPage,
        size: productPageSize,
        month: selectedMonth || undefined,
        branchId: selectedBranchId || undefined,
      });

      if (res.status === "success") {
        setTopProductsPage(res.data);
      }
    } catch (error) {
      console.error(error);
      showToast.error("Không thể tải danh sách mặt hàng bán chạy!");
    } finally {
      setLoadingProducts(false);
    }
  }, [
    productCategoryId,
    productPage,
    productPageSize,
    selectedMonth,
    selectedBranchId,
  ]);

  useEffect(() => {
    fetchOverviewData();
  }, [fetchOverviewData]);

  useEffect(() => {
    fetchTopProducts();
  }, [fetchTopProducts]);

  const handleExport = async (format: "PDF" | "XLSX") => {
    if (exportingFormat) return;
    setExportingFormat(format);
    try {
      const activeBranchName = selectedBranchId
        ? topBranches?.items?.find((b) => b.branchId === selectedBranchId)
            ?.branchName || "Chi nhánh đã chọn"
        : "Tất cả chi nhánh";

      const payload = {
        periodLabel: PERIOD_LABELS[periodKey],
        selectedMonth,
        branchName: activeBranchName,
        stats,
        revenueChart,
        categoryRevenue,
        topBranches,
        topProducts: topProductsPage,
      };

      if (format === "XLSX") {
        await exportDashboardToExcel(payload);
        showToast.success("Xuất báo cáo Excel thành công!");
      } else {
        await exportDashboardToPdf(payload);
        showToast.success("Xuất báo cáo PDF thành công!");
      }
    } catch (error) {
      console.error(error);
      showToast.error(
        error instanceof Error
          ? error.message
          : `Xuất báo cáo ${format} thất bại!`,
      );
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <DashboardHeader
          periodKey={periodKey}
          onPeriodChange={(key) => {
            setPeriodKey(key);
            setProductPage(0);
          }}
          selectedMonth={selectedMonth}
          onMonthChange={(m) => {
            setSelectedMonth(m);
            setProductPage(0);
          }}
          selectedBranchId={selectedBranchId}
          branches={topBranches?.items || []}
          onBranchChange={(bId) => {
            setSelectedBranchId(bId);
            setProductPage(0);
          }}
          exportingFormat={exportingFormat}
          onExport={handleExport}
        />

        <StatCards stats={stats} loading={loadingOverview} />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          <div className="xl:col-span-8">
            <RevenueChart data={revenueChart} loading={loadingOverview} />
          </div>
          <div className="xl:col-span-4">
            <TopBranches
              data={topBranches}
              selectedMonth={selectedMonth}
              selectedBranchId={selectedBranchId}
              loading={loadingOverview}
              onSelectBranch={(branchId) => {
                setSelectedBranchId((prev) =>
                  prev === branchId ? "" : branchId,
                );
                setProductPage(0);
              }}
            />
          </div>
        </div>

        <CategoryRevenue
          data={categoryRevenue}
          selectedCategoryId={productCategoryId}
          loading={loadingOverview}
          onSelectCategory={(catId) => {
            setProductCategoryId((prev) => (prev === catId ? "" : catId));
            setProductPage(0);
          }}
        />

        <TopSellingProductsTable
          data={topProductsPage}
          categories={categoryRevenue?.categories || []}
          selectedCategoryId={productCategoryId}
          loading={loadingProducts}
          currentPage={productPage}
          pageSize={productPageSize}
          onCategoryChange={(catId) => {
            setProductCategoryId(catId);
            setProductPage(0);
          }}
          onPageChange={(newPage) => setProductPage(newPage)}
          onPageSizeChange={(newSize) => {
            setProductPageSize(newSize);
            setProductPage(0);
          }}
        />
      </div>
    </div>
  );
}
