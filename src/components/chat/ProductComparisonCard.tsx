"use client";

import { ChatComparisonTable } from "@/src/services/customer/aiService";

interface ProductComparisonCardProps {
  table?: ChatComparisonTable | null;
}

export default function ProductComparisonCard({
  table,
}: ProductComparisonCardProps) {
  if (!table || !table.headers?.length || !table.rows?.length) return null;

  return (
    <div className="pt-1 overflow-x-auto">
      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead>
            <tr className="bg-emerald-50/90 border-b border-slate-200">
              {table.headers.map((header, idx) => (
                <th
                  key={idx}
                  className={`py-2 px-2.5 font-bold text-slate-800 ${
                    idx === 0 ? "bg-slate-100/80 text-slate-600 w-24" : ""
                  }`}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-50/70">
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`py-1.5 px-2.5 align-top ${
                      cIdx === 0
                        ? "font-semibold text-slate-600 bg-slate-50/60"
                        : "text-slate-800"
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
