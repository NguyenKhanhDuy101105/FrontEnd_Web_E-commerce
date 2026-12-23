import ExcelJS from "exceljs";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import {
  CategoryRevenueData,
  DashboardStatsData,
  RevenueChartData,
  TopBranchesData,
  TopProductsPageData,
} from "@/src/services/admin/adminDashboardService";

export interface DashboardExportPayload {
  periodLabel: string;
  selectedMonth: string;
  branchName: string;
  stats: DashboardStatsData | null;
  revenueChart: RevenueChartData | null;
  categoryRevenue: CategoryRevenueData | null;
  topBranches: TopBranchesData | null;
  topProducts: TopProductsPageData | null;
}

const formatCurrency = (val?: number | null) =>
  `${Math.round(Number(val || 0)).toLocaleString("vi-VN")} đ`;

const formatPercent = (val?: number | null) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return "Chưa có dữ liệu";
  }
  const num = Number(val);
  return `${num > 0 ? "+" : ""}${num.toFixed(1)}%`;
};

const escapeHtml = (str: string) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function pickNumber(obj: unknown, paths: string[]): number | null {
  if (!obj || typeof obj !== "object") return null;
  for (const path of paths) {
    const keys = path.split(".");
    let cur: unknown = obj;
    for (const k of keys) {
      if (
        cur &&
        typeof cur === "object" &&
        k in (cur as Record<string, unknown>)
      ) {
        cur = (cur as Record<string, unknown>)[k];
      } else {
        cur = undefined;
        break;
      }
    }
    if (
      cur !== null &&
      cur !== undefined &&
      cur !== "" &&
      !Number.isNaN(Number(cur))
    ) {
      return Number(cur);
    }
  }
  return null;
}

function pickString(obj: unknown, paths: string[]): string {
  if (!obj || typeof obj !== "object") return "";
  for (const path of paths) {
    const keys = path.split(".");
    let cur: unknown = obj;
    for (const k of keys) {
      if (
        cur &&
        typeof cur === "object" &&
        k in (cur as Record<string, unknown>)
      ) {
        cur = (cur as Record<string, unknown>)[k];
      } else {
        cur = undefined;
        break;
      }
    }
    if (typeof cur === "string" && cur.trim()) {
      return cur.trim();
    }
  }
  return "";
}

function extractNormalizedKpis(payload: DashboardExportPayload) {
  const s = payload.stats as unknown;
  const series = payload.revenueChart?.series || [];
  const totalSeriesRevenue = series.reduce(
    (acc, i) => acc + (i.actualRevenue || 0),
    0,
  );
  const totalSeriesOrders = series.reduce(
    (acc, i) => acc + (i.orderCount || 0),
    0,
  );

  const activeBranches =
    pickNumber(s, [
      "branches.activeCount",
      "activeBranches",
      "totalBranches",
      "branchCount",
    ]) ??
    payload.topBranches?.totalBranches ??
    payload.topBranches?.items?.length ??
    0;

  const currentRevenue =
    pickNumber(s, [
      "revenue.current",
      "totalRevenue",
      "gmv",
      "currentRevenue",
      "monthlyRevenue",
    ]) ?? totalSeriesRevenue;

  const revenueGrowth = pickNumber(s, [
    "revenue.growthPercent",
    "revenueGrowthPercent",
    "gmvGrowthPercent",
    "revenueGrowth",
  ]);

  const targetRevenue =
    pickNumber(s, [
      "revenue.target",
      "targetRevenue",
      "targetGmv",
      "revenueTarget",
    ]) ?? 0;

  const targetAchievement = pickNumber(s, [
    "revenue.targetAchievementPercent",
    "targetAchievementPercent",
    "kpiAchievementPercent",
  ]);

  const completedOrders =
    pickNumber(s, [
      "orders.completedCount",
      "completedOrders",
      "totalOrders",
      "orderCount",
    ]) ?? totalSeriesOrders;

  const orderGrowth = pickNumber(s, [
    "orders.growthPercent",
    "orderGrowthPercent",
    "ordersGrowthPercent",
    "orderGrowth",
  ]);

  const onTimeFulfillment = pickNumber(s, [
    "orders.onTimeFulfillmentPercent",
    "onTimeFulfillmentPercent",
    "onTimeRate",
  ]);

  const avgOrderValue =
    pickNumber(s, ["orders.averageOrderValue", "averageOrderValue", "aov"]) ??
    (completedOrders > 0 ? Math.round(currentRevenue / completedOrders) : 0);

  const activeUsers =
    pickNumber(s, [
      "customers.activeUsers",
      "activeUsers",
      "activeCustomers",
      "totalCustomers",
    ]) ?? 0;

  const retentionPercent = pickNumber(s, [
    "customers.retentionPercent",
    "retentionPercent",
    "customerRetentionPercent",
  ]);

  const vipMembers = pickNumber(s, [
    "customers.vipMembers",
    "vipMembers",
    "vipCustomers",
  ]);

  return {
    activeBranches,
    currentRevenue,
    revenueGrowth,
    targetRevenue,
    targetAchievement,
    completedOrders,
    orderGrowth,
    onTimeFulfillment,
    avgOrderValue,
    activeUsers,
    retentionPercent,
    vipMembers,
  };
}

export async function exportDashboardToExcel(payload: DashboardExportPayload) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "UrbanMart Admin";
  workbook.created = new Date();

  const headerFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0D5C3A" },
  };
  const subHeaderFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFECFDF5" },
  };
  const zebraFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF8FAFC" },
  };
  const borderThin: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FFCBD5E1" } },
    left: { style: "thin", color: { argb: "FFCBD5E1" } },
    bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
    right: { style: "thin", color: { argb: "FFCBD5E1" } },
  };

  const exportedAt = new Date().toLocaleString("vi-VN");
  const kpi = extractNormalizedKpis(payload);

  const summarySheet = workbook.addWorksheet("1. Tổng quan KPI", {
    views: [{ showGridLines: true }],
  });

  summarySheet.mergeCells("A1:D1");
  const titleCell = summarySheet.getCell("A1");
  titleCell.value = "BÁO CÁO TỔNG QUAN HOẠT ĐỘNG KINH DOANH - URBANMART";
  titleCell.font = {
    name: "Arial",
    size: 14,
    bold: true,
    color: { argb: "FF0D5C3A" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "left" };
  summarySheet.getRow(1).height = 28;

  summarySheet.mergeCells("A2:D2");
  const metaCell = summarySheet.getCell("A2");
  metaCell.value = `Kỳ báo cáo: ${payload.periodLabel} (${payload.selectedMonth})  |  Phạm vi: ${payload.branchName}  |  Ngày xuất: ${exportedAt}`;
  metaCell.font = {
    name: "Arial",
    size: 10,
    italic: true,
    color: { argb: "FF475569" },
  };
  summarySheet.getRow(2).height = 20;

  summarySheet.addRow([]);

  const headerRow = summarySheet.addRow([
    "STT",
    "Chỉ tiêu đánh giá",
    "Giá trị thực tế",
    "Ghi chú / Đánh giá",
  ]);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.fill = headerFill;
    cell.font = {
      name: "Arial",
      size: 11,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = borderThin;
  });

  const kpiRows: [number, string, string | number, string, string?][] = [
    [
      1,
      "Số lượng chi nhánh hoạt động",
      kpi.activeBranches,
      "Cơ sở đang vận hành trên toàn hệ thống",
      "#,##0",
    ],
    [
      2,
      "Tổng doanh thu thực tế (GMV)",
      kpi.currentRevenue,
      `So với kỳ trước: ${formatPercent(kpi.revenueGrowth)}`,
      '#,##0 "đ"',
    ],
    [
      3,
      "Tỷ lệ tăng trưởng doanh thu (%)",
      kpi.revenueGrowth !== null ? kpi.revenueGrowth / 100 : "Chưa có dữ liệu",
      "Biến động doanh thu so với cùng kỳ trước",
      "0.0%",
    ],
    [
      4,
      "Mục tiêu doanh thu kế hoạch (Target GMV)",
      kpi.targetRevenue,
      "Chỉ tiêu doanh thu được giao trong kỳ",
      '#,##0 "đ"',
    ],
    [
      5,
      "Tỷ lệ hoàn thành mục tiêu doanh thu (%)",
      kpi.targetAchievement !== null ? kpi.targetAchievement / 100 : 0,
      "Mức độ đạt kế hoạch doanh thu",
      "0.0%",
    ],
    [
      6,
      "Tổng số đơn hàng hoàn thành",
      kpi.completedOrders,
      `Tăng trưởng đơn hàng: ${formatPercent(kpi.orderGrowth)}`,
      "#,##0",
    ],
    [
      7,
      "Tỷ lệ tăng trưởng đơn hàng (%)",
      kpi.orderGrowth !== null ? kpi.orderGrowth / 100 : "Chưa có dữ liệu",
      "Biến động số lượng đơn thành công",
      "0.0%",
    ],
    [
      8,
      "Tỷ lệ giao hàng đúng hạn (%)",
      kpi.onTimeFulfillment !== null
        ? kpi.onTimeFulfillment / 100
        : "Chưa có dữ liệu",
      "Đơn giao đúng khung giờ cam kết",
      "0.0%",
    ],
    [
      9,
      "Giá trị trung bình mỗi đơn hàng (AOV)",
      kpi.avgOrderValue,
      "Doanh thu bình quân trên 1 đơn thành công",
      '#,##0 "đ"',
    ],
    [
      10,
      "Khách hàng hoạt động trong kỳ",
      kpi.activeUsers,
      "Số khách hàng có phát sinh giao dịch",
      "#,##0",
    ],
    [
      11,
      "Tỷ lệ khách hàng quay lại (%)",
      kpi.retentionPercent !== null
        ? kpi.retentionPercent / 100
        : "Chưa có dữ liệu",
      "Tỷ lệ giữ chân khách hàng cũ",
      "0.0%",
    ],
    [
      12,
      "Số lượng thành viên VIP",
      kpi.vipMembers !== null ? kpi.vipMembers : "Chưa có dữ liệu",
      "Khách hàng thân thiết hạng VIP",
      "#,##0",
    ],
  ];

  kpiRows.forEach((item, idx) => {
    const row = summarySheet.addRow([item[0], item[1], item[2], item[3]]);
    row.height = 22;
    row.eachCell((cell, colNumber) => {
      cell.font = {
        name: "Arial",
        size: 10,
        bold: colNumber === 2 || colNumber === 3,
        color: { argb: "FF1E293B" },
      };
      cell.border = borderThin;
      if (idx % 2 === 1) cell.fill = zebraFill;
      if (colNumber === 1) {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      } else if (colNumber === 3) {
        cell.alignment = { vertical: "middle", horizontal: "right" };
        if (typeof item[2] === "number" && item[4]) {
          cell.numFmt = item[4];
        }
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      }
    });
  });

  summarySheet.columns = [
    { width: 8 },
    { width: 42 },
    { width: 24 },
    { width: 44 },
  ];

  const series = payload.revenueChart?.series || [];
  if (series.length > 0) {
    const revSheet = workbook.addWorksheet("2. Biến động doanh thu");
    revSheet.mergeCells("A1:F1");
    const rTitle = revSheet.getCell("A1");
    rTitle.value = `CHI TIẾT BIẾN ĐỘNG DOANH THU THEO THỜI GIAN (${payload.selectedMonth})`;
    rTitle.font = {
      name: "Arial",
      size: 13,
      bold: true,
      color: { argb: "FF0D5C3A" },
    };
    revSheet.getRow(1).height = 26;
    revSheet.addRow([]);

    const rHeader = revSheet.addRow([
      "Ngày / Kỳ",
      "Thứ",
      "Doanh thu thực tế",
      "Mục tiêu kế hoạch",
      "Số đơn hàng",
      "Tăng trưởng đơn (%)",
    ]);
    rHeader.height = 24;
    rHeader.eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = {
        name: "Arial",
        size: 10,
        bold: true,
        color: { argb: "FFFFFFFF" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = borderThin;
    });

    let sumActual = 0;
    let sumTarget = 0;
    let sumOrders = 0;

    series.forEach((pt, idx) => {
      sumActual += pt.actualRevenue || 0;
      sumTarget += pt.targetRevenue || 0;
      sumOrders += pt.orderCount || 0;

      const row = revSheet.addRow([
        new Date(pt.date).toLocaleDateString("vi-VN"),
        pt.dayOfWeekLabel || "",
        Number(pt.actualRevenue || 0),
        Number(pt.targetRevenue || 0),
        Number(pt.orderCount || 0),
        Number((pt.orderGrowthPercent ?? 0) / 100),
      ]);
      row.height = 20;
      row.eachCell((cell, col) => {
        cell.font = { name: "Arial", size: 10 };
        cell.border = borderThin;
        if (idx % 2 === 1) cell.fill = zebraFill;
        if (col === 1 || col === 2) {
          cell.alignment = { vertical: "middle", horizontal: "center" };
        } else {
          cell.alignment = { vertical: "middle", horizontal: "right" };
          if (col === 3 || col === 4) cell.numFmt = '#,##0 "đ"';
          if (col === 5) cell.numFmt = "#,##0";
          if (col === 6) cell.numFmt = "0.0%";
        }
      });
    });

    const totalRow = revSheet.addRow([
      "TỔNG CỘNG",
      "",
      sumActual,
      sumTarget,
      sumOrders,
      "",
    ]);
    totalRow.height = 23;
    totalRow.eachCell((cell, col) => {
      cell.fill = subHeaderFill;
      cell.font = {
        name: "Arial",
        size: 10,
        bold: true,
        color: { argb: "FF0D5C3A" },
      };
      cell.border = borderThin;
      if (col === 3 || col === 4) cell.numFmt = '#,##0 "đ"';
      if (col === 5) cell.numFmt = "#,##0";
    });

    revSheet.columns = [
      { width: 16 },
      { width: 14 },
      { width: 22 },
      { width: 22 },
      { width: 16 },
      { width: 20 },
    ];
  }

  const branchItems = payload.topBranches?.items || [];
  if (branchItems.length > 0) {
    const bSheet = workbook.addWorksheet("3. Hiệu quả chi nhánh");
    bSheet.mergeCells("A1:F1");
    const bTitle = bSheet.getCell("A1");
    bTitle.value = `BẢNG XẾP HẠNG DOANH THU CÁC CHI NHÁNH (${payload.selectedMonth})`;
    bTitle.font = {
      name: "Arial",
      size: 13,
      bold: true,
      color: { argb: "FF0D5C3A" },
    };
    bSheet.getRow(1).height = 26;
    bSheet.addRow([]);

    const bHeader = bSheet.addRow([
      "Hạng",
      "Tên chi nhánh",
      "Khu vực / Mã chi nhánh",
      "Doanh thu thực tế",
      "Hoàn thành KPI (%)",
      "Tăng trưởng MoM (%)",
    ]);
    bHeader.height = 24;
    bHeader.eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = {
        name: "Arial",
        size: 10,
        bold: true,
        color: { argb: "FFFFFFFF" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = borderThin;
    });

    branchItems.forEach((b, idx) => {
      const locationOrCode =
        pickString(b, ["district", "address", "area", "branchCode", "code"]) ||
        "Đang hoạt động";
      const kpiPct =
        pickNumber(b, [
          "kpiAchievementPercent",
          "achievementPercent",
          "targetPercent",
          "contributionPercent",
        ]) ?? 0;

      const row = bSheet.addRow([
        b.rank ?? idx + 1,
        b.branchName,
        locationOrCode,
        Number(b.revenue || 0),
        kpiPct / 100,
        b.momGrowthPercent != null ? Number(b.momGrowthPercent) / 100 : "N/A",
      ]);
      row.height = 21;
      row.eachCell((cell, col) => {
        cell.font = { name: "Arial", size: 10, bold: col === 2 };
        cell.border = borderThin;
        if (idx % 2 === 1) cell.fill = zebraFill;
        if (col === 1)
          cell.alignment = { vertical: "middle", horizontal: "center" };
        if (col >= 4) {
          cell.alignment = { vertical: "middle", horizontal: "right" };
          if (col === 4) cell.numFmt = '#,##0 "đ"';
          if (col === 5) cell.numFmt = "0.0%";
          if (col === 6 && typeof cell.value === "number") cell.numFmt = "0.0%";
        }
      });
    });

    bSheet.columns = [
      { width: 8 },
      { width: 28 },
      { width: 32 },
      { width: 22 },
      { width: 20 },
      { width: 20 },
    ];
  }

  const productItems = payload.topProducts?.content || [];
  if (productItems.length > 0) {
    const pSheet = workbook.addWorksheet("4. Mặt hàng bán chạy");
    pSheet.mergeCells("A1:G1");
    const pTitle = pSheet.getCell("A1");
    pTitle.value = `TOP MẶT HÀNG BÁN CHẠY NHẤT (${payload.selectedMonth})`;
    pTitle.font = {
      name: "Arial",
      size: 13,
      bold: true,
      color: { argb: "FF0D5C3A" },
    };
    pSheet.getRow(1).height = 26;
    pSheet.addRow([]);

    const pHeader = pSheet.addRow([
      "Mã SKU",
      "Tên sản phẩm",
      "Danh mục",
      "Số lượng đã bán",
      "Doanh thu",
      "Đóng góp GMV (%)",
      "Tồn kho hiện tại",
    ]);
    pHeader.height = 24;
    pHeader.eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = {
        name: "Arial",
        size: 10,
        bold: true,
        color: { argb: "FFFFFFFF" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = borderThin;
    });

    productItems.forEach((p, idx) => {
      const row = pSheet.addRow([
        p.sku,
        p.productName,
        p.categoryName,
        Number(p.soldQuantity || 0),
        Number(p.revenue || 0),
        Number((p.gmvContributionPercent ?? 0) / 100),
        Number(p.totalStock || 0),
      ]);
      row.height = 21;
      row.eachCell((cell, col) => {
        cell.font = { name: "Arial", size: 10, bold: col === 2 };
        cell.border = borderThin;
        if (idx % 2 === 1) cell.fill = zebraFill;
        if (col === 1)
          cell.alignment = { vertical: "middle", horizontal: "center" };
        if (col >= 4) {
          cell.alignment = { vertical: "middle", horizontal: "right" };
          if (col === 4 || col === 7) cell.numFmt = "#,##0";
          if (col === 5) cell.numFmt = '#,##0 "đ"';
          if (col === 6) cell.numFmt = "0.0%";
        }
      });
    });

    pSheet.columns = [
      { width: 14 },
      { width: 34 },
      { width: 22 },
      { width: 18 },
      { width: 22 },
      { width: 18 },
      { width: 18 },
    ];
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Bao-cao-UrbanMart-${payload.selectedMonth || "tong-hop"}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

function buildRevenueSvgChart(series: RevenueChartData["series"]): string {
  if (!series || series.length === 0) return "";
  const w = 680;
  const h = 170;
  const padL = 55;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxVal = Math.max(
    1,
    ...series.map((s) => Math.max(s.actualRevenue || 0, s.targetRevenue || 0)),
  );

  const points = series.map((pt, i) => {
    const x =
      series.length === 1
        ? padL + plotW / 2
        : padL + (i / (series.length - 1)) * plotW;
    const y = padT + plotH - ((pt.actualRevenue || 0) / maxVal) * plotH;
    const d = new Date(pt.date);
    return { x, y, label: `${d.getDate()}/${d.getMonth() + 1}` };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${padT + plotH} L ${points[0].x.toFixed(1)} ${padT + plotH} Z`;

  const step = Math.max(1, Math.ceil(points.length / 7));
  const xLabels = points
    .filter((_, idx) => idx % step === 0 || idx === points.length - 1)
    .map(
      (p) =>
        `<text x="${p.x.toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="9" fill="#64748b">${p.label}</text>`,
    )
    .join("");

  const formatShort = (v: number) =>
    v >= 1_000_000
      ? `${(v / 1_000_000).toFixed(1)}tr`
      : v >= 1_000
        ? `${Math.round(v / 1_000)}k`
        : `${Math.round(v)}`;

  return `
    <svg width="100%" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="display:block;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
      <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="#e2e8f0" stroke-dasharray="3 3" />
      <line x1="${padL}" y1="${padT + plotH / 2}" x2="${w - padR}" y2="${padT + plotH / 2}" stroke="#e2e8f0" stroke-dasharray="3 3" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#cbd5e1" />
      <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" font-size="9" fill="#64748b">${formatShort(maxVal)}</text>
      <text x="${padL - 6}" y="${padT + plotH / 2 + 3}" text-anchor="end" font-size="9" fill="#64748b">${formatShort(maxVal / 2)}</text>
      <text x="${padL - 6}" y="${padT + plotH}" text-anchor="end" font-size="9" fill="#64748b">0</text>
      <path d="${areaPath}" fill="rgba(13,92,58,0.14)" />
      <path d="${linePath}" fill="none" stroke="#0d5c3a" stroke-width="2.2" />
      ${points.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.5" fill="#0d5c3a" />`).join("")}
      ${xLabels}
    </svg>
  `;
}

export async function exportDashboardToPdf(payload: DashboardExportPayload) {
  const kpi = extractNormalizedKpis(payload);
  const exportedAt = new Date().toLocaleString("vi-VN");
  const chartSvg = buildRevenueSvgChart(payload.revenueChart?.series || []);

  const branches = payload.topBranches?.items || [];
  const categories = payload.categoryRevenue?.categories || [];
  const products = payload.topProducts?.content || [];
  const maxBranchRev = Math.max(1, ...branches.map((b) => b.revenue || 0));

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = "900px";
  iframe.style.height = "1600px";
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";
  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      throw new Error("Không thể khởi tạo khung xuất báo cáo PDF");
    }

    iframeDoc.open();
    iframeDoc.write(`
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="UTF-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            width: 900px;
            background: #ffffff;
            color: #0f172a;
            padding: 32px 36px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            font-size: 12px;
            line-height: 1.45;
          }
        </style>
      </head>
      <body>
        <div id="pdf-root" style="background:#ffffff;color:#0f172a;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0d5c3a;padding-bottom:14px;margin-bottom:18px;">
            <div>
              <div style="font-size:22px;font-weight:800;color:#0d5c3a;letter-spacing:-0.3px;">URBANMART</div>
              <div style="font-size:11px;color:#64748b;margin-top:2px;">Hệ thống Siêu thị Thực phẩm &amp; Tiêu dùng</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:16px;font-weight:800;color:#0f172a;text-transform:uppercase;">Báo cáo Tổng quan Kinh doanh</div>
              <div style="font-size:11px;color:#475569;margin-top:3px;">Kỳ báo cáo: <strong>${escapeHtml(payload.periodLabel)}</strong> (${escapeHtml(payload.selectedMonth)})</div>
              <div style="font-size:11px;color:#475569;margin-top:2px;">Phạm vi: <strong>${escapeHtml(payload.branchName)}</strong> • Xuất lúc: ${escapeHtml(exportedAt)}</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px;">
            <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;background:#f8fafc;">
              <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Doanh thu thực tế (GMV)</div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;margin:4px 0 2px;">${formatCurrency(kpi.currentRevenue)}</div>
              <div style="font-size:10px;color:#0d5c3a;font-weight:600;">Tăng trưởng: ${formatPercent(kpi.revenueGrowth)}</div>
            </div>
            <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;background:#f8fafc;">
              <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Đơn hàng hoàn thành</div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;margin:4px 0 2px;">${kpi.completedOrders.toLocaleString("vi-VN")} đơn</div>
              <div style="font-size:10px;color:#0d5c3a;font-weight:600;">Giá trị TB: ${formatCurrency(kpi.avgOrderValue)}</div>
            </div>
            <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;background:#f8fafc;">
              <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Khách hàng hoạt động</div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;margin:4px 0 2px;">${kpi.activeUsers.toLocaleString("vi-VN")} khách</div>
              <div style="font-size:10px;color:#0d5c3a;font-weight:600;">Quay lại: ${formatPercent(kpi.retentionPercent)}</div>
            </div>
            <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;background:#f8fafc;">
              <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Chi nhánh vận hành</div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;margin:4px 0 2px;">${kpi.activeBranches} cơ sở</div>
              <div style="font-size:10px;color:#0d5c3a;font-weight:600;">Hoàn thành KPI: ${formatPercent(kpi.targetAchievement)}</div>
            </div>
          </div>

          ${
            chartSvg
              ? `<div style="margin-bottom:18px;">
                  <div style="font-size:13px;font-weight:700;color:#0d5c3a;margin-bottom:8px;padding-left:8px;border-left:3px solid #0d5c3a;">
                    1. Biểu đồ Biến động Doanh thu Thực tế
                  </div>
                  ${chartSvg}
                </div>`
              : ""
          }

          ${
            branches.length > 0
              ? `<div style="margin-bottom:18px;">
                  <div style="font-size:13px;font-weight:700;color:#0d5c3a;margin-bottom:8px;padding-left:8px;border-left:3px solid #0d5c3a;">
                    2. Hiệu quả Kinh doanh theo Chi nhánh
                  </div>
                  <table style="width:100%;border-collapse:collapse;font-size:11px;">
                    <thead>
                      <tr>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:center;padding:7px 8px;border:1px solid #0d5c3a;width:48px;">Hạng</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:left;padding:7px 8px;border:1px solid #0d5c3a;">Chi nhánh</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:right;padding:7px 8px;border:1px solid #0d5c3a;">Doanh thu thực tế</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:left;padding:7px 8px;border:1px solid #0d5c3a;width:150px;">Tỷ trọng / KPI</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:right;padding:7px 8px;border:1px solid #0d5c3a;">Tăng trưởng</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${branches
                        .map((b, i) => {
                          const pct = Math.min(
                            100,
                            Math.round(((b.revenue || 0) / maxBranchRev) * 100),
                          );
                          const bg = i % 2 === 1 ? "#f8fafc" : "#ffffff";
                          return `<tr>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:center;font-weight:700;background:${bg};">${b.rank ?? i + 1}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;font-weight:700;background:${bg};">${escapeHtml(b.branchName)}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:700;background:${bg};">${formatCurrency(b.revenue)}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;background:${bg};">
                              <div style="width:100%;background:#e2e8f0;height:7px;border-radius:4px;overflow:hidden;">
                                <div style="height:100%;background:#0d5c3a;border-radius:4px;width:${pct}%;"></div>
                              </div>
                            </td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;background:${bg};">${formatPercent(b.momGrowthPercent)}</td>
                          </tr>`;
                        })
                        .join("")}
                    </tbody>
                  </table>
                </div>`
              : ""
          }

          ${
            categories.length > 0
              ? `<div style="margin-bottom:18px;">
                  <div style="font-size:13px;font-weight:700;color:#0d5c3a;margin-bottom:8px;padding-left:8px;border-left:3px solid #0d5c3a;">
                    3. Cơ cấu Doanh thu theo Danh mục
                  </div>
                  <table style="width:100%;border-collapse:collapse;font-size:11px;">
                    <thead>
                      <tr>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:left;padding:7px 8px;border:1px solid #0d5c3a;">Danh mục sản phẩm</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:right;padding:7px 8px;border:1px solid #0d5c3a;">Số lượng bán</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:right;padding:7px 8px;border:1px solid #0d5c3a;">Doanh thu</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:right;padding:7px 8px;border:1px solid #0d5c3a;">Tỷ trọng (%)</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${categories
                        .map((c, i) => {
                          const soldQty =
                            pickNumber(c, [
                              "soldQuantity",
                              "quantity",
                              "totalSold",
                              "orderCount",
                            ]) ?? 0;
                          const catRev =
                            pickNumber(c, [
                              "revenue",
                              "totalRevenue",
                              "amount",
                              "gmv",
                            ]) ?? 0;
                          const sharePct =
                            pickNumber(c, [
                              "contributionPercent",
                              "sharePercent",
                              "percentage",
                              "percent",
                            ]) ?? 0;
                          const bg = i % 2 === 1 ? "#f8fafc" : "#ffffff";

                          return `<tr>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;font-weight:700;background:${bg};">${escapeHtml(c.categoryName)}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;background:${bg};">${soldQty.toLocaleString("vi-VN")}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:700;background:${bg};">${formatCurrency(catRev)}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;background:${bg};">${sharePct.toFixed(1)}%</td>
                          </tr>`;
                        })
                        .join("")}
                    </tbody>
                  </table>
                </div>`
              : ""
          }

          ${
            products.length > 0
              ? `<div style="margin-bottom:18px;">
                  <div style="font-size:13px;font-weight:700;color:#0d5c3a;margin-bottom:8px;padding-left:8px;border-left:3px solid #0d5c3a;">
                    4. Top Mặt hàng Bán chạy nhất
                  </div>
                  <table style="width:100%;border-collapse:collapse;font-size:11px;">
                    <thead>
                      <tr>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:center;padding:7px 8px;border:1px solid #0d5c3a;width:85px;">Mã SKU</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:left;padding:7px 8px;border:1px solid #0d5c3a;">Tên sản phẩm</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:left;padding:7px 8px;border:1px solid #0d5c3a;">Danh mục</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:right;padding:7px 8px;border:1px solid #0d5c3a;">Đã bán</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:right;padding:7px 8px;border:1px solid #0d5c3a;">Doanh thu</th>
                        <th style="background:#0d5c3a;color:#fff;font-weight:700;text-align:right;padding:7px 8px;border:1px solid #0d5c3a;">Tồn kho</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${products
                        .map((p, i) => {
                          const bg = i % 2 === 1 ? "#f8fafc" : "#ffffff";
                          return `<tr>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:center;background:${bg};">${escapeHtml(p.sku || "")}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;font-weight:700;background:${bg};">${escapeHtml(p.productName)}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;background:${bg};">${escapeHtml(p.categoryName || "")}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;background:${bg};">${Number(p.soldQuantity || 0).toLocaleString("vi-VN")} ${escapeHtml(p.unit || "")}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:700;background:${bg};">${formatCurrency(p.revenue)}</td>
                            <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;background:${bg};">${Number(p.totalStock || 0).toLocaleString("vi-VN")} ${escapeHtml(p.unit || "")}</td>
                          </tr>`;
                        })
                        .join("")}
                    </tbody>
                  </table>
                </div>`
              : ""
          }

          <div style="margin-top:20px;padding-top:10px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;font-size:10px;color:#64748b;">
            <span>Báo cáo được trích xuất tự động từ Hệ thống Quản trị UrbanMart</span>
            <span>Người lập báo cáo: Quản trị viên hệ thống</span>
          </div>
        </div>
      </body>
      </html>
    `);
    iframeDoc.close();

    const targetEl = iframeDoc.getElementById("pdf-root") || iframeDoc.body;
    iframe.style.height = `${targetEl.scrollHeight + 80}px`;

    const canvas = await html2canvas(targetEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const usableWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - margin * 2;
    const imgHeight = (canvas.height * usableWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = margin;

    pdf.addImage(imgData, "PNG", margin, position, usableWidth, imgHeight);
    heightLeft -= usableHeight;

    while (heightLeft > 0) {
      position = margin - (imgHeight - heightLeft);
      pdf.addPage();
      pdf.addImage(imgData, "PNG", margin, position, usableWidth, imgHeight);
      heightLeft -= usableHeight;
    }

    pdf.save(`Bao-cao-UrbanMart-${payload.selectedMonth || "tong-hop"}.pdf`);
  } finally {
    document.body.removeChild(iframe);
  }
}
