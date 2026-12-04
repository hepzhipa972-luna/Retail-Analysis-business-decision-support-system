import { useState, useEffect } from "react";
import { ComposedChart, BarChart, Bar, Cell, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, ReferenceLine, Legend } from "recharts";
import { formatINR, inrTooltip } from "../utils/currency";
import { apiGet } from "../utils/api";
import ExportButtons from "../components/ExportButtons";

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#60a5fa", "#8b5cf6"];

export function FinancialReports() {
  const [data, setData] = useState({ summary: {}, monthly: [], byCategory: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet("/api/financial")
      .then((res) => setData({ ...res, monthly: [...(res.monthly || [])].sort((a, b) => a.month.localeCompare(b.month)) }))
      .catch((e) => { if (e.status === 401) window.location.href = "/login"; })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading"><div className="loader"></div>Loading Financial Report...</div>;

  const s = data.summary || {};

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <h1 style={{ margin: 0 }}>Financial Reports</h1>
        <ExportButtons
          title="Financial Report"
          head={["Month", "Revenue", "COGS", "Profit"]}
          body={(data.monthly || []).map((m) => [m.month, m.revenue, m.cogs, m.profit])}
        />
      </div>

      <div className="kpi-grid">
        <div className="kpi-card" style={{ borderTop: "4px solid #2563eb" }}>
          <h4>Total Revenue</h4>
          <p className="kpi-value" style={{ color: "#1e40af" }}>{formatINR(s.revenue)}</p>
        </div>
        <div className="kpi-card" style={{ borderTop: "4px solid #f59e0b" }}>
          <h4>Cost of Goods Sold</h4>
          <p className="kpi-value" style={{ color: "#b45309" }}>{formatINR(s.cogs)}</p>
        </div>
        <div className="kpi-card" style={{ borderTop: "4px solid #10b981" }}>
          <h4>Gross Profit</h4>
          <p className="kpi-value" style={{ color: "#047857" }}>{formatINR(s.profit)}</p>
        </div>
        <div className="kpi-card" style={{ borderTop: "4px solid #8b5cf6" }}>
          <h4>Inventory Value</h4>
          <p className="kpi-value" style={{ color: "#6d28d9" }}>{formatINR(s.inventoryValue)}</p>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card full-width">
          <h3>Monthly Financial Performance</h3>
          {data.monthly.length > 0 ? (
            <ResponsiveContainer width="100%" height={360}>
              <ComposedChart data={data.monthly} margin={{ top: 30, right: 30, bottom: 30, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" interval={0} tick={{ fill: "#475569", fontSize: 9 }} angle={-25} textAnchor="end" height={70} />
                <YAxis yAxisId="rev" tick={{ fill: "#475569" }} />
                <YAxis yAxisId="pf" orientation="right" tick={{ fill: "#475569" }} />
                <Tooltip formatter={inrTooltip} contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
                <Legend wrapperStyle={{ color: "#475569", fontSize: 12 }} />
                <Bar yAxisId="rev" dataKey="revenue" name="Revenue" fill="#2563eb" radius={[6, 6, 0, 0]} barSize={14} />
                <Line yAxisId="pf" type="monotone" dataKey="profit" name="Profit" stroke="#10b981" strokeWidth={3} dot={{ r: 3, fill: "#10b981" }} />
                <ReferenceLine yAxisId="pf" y={0} stroke="#64748b" strokeDasharray="3 3" />
              </ComposedChart>
            </ResponsiveContainer>
          ) : <p className="no-data">No monthly data available</p>}
        </div>

        <div className="chart-card">
          <h3>Revenue by Category</h3>
          {data.byCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={data.byCategory} dataKey="revenue" nameKey="category" cx="50%" cy="50%" outerRadius={110} labelLine={false} label={false}>
                  {data.byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={inrTooltip} contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="no-data">No data available</p>}
        </div>

        <div className="chart-card">
          <h3>Profit by Category</h3>
          {data.byCategory.length > 0 ? (
            <div className="profit-bars">
              {(() => {
                const maxAbs = Math.max(...data.byCategory.map((c) => Math.abs(c.profit)), 1);
                const rows = [...data.byCategory].sort((a, b) => b.profit - a.profit);
                return rows.map((c) => {
                  const pct = (Math.abs(c.profit) / maxAbs) * 50;
                  const positive = c.profit >= 0;
                  return (
                    <div key={c.category} className="profit-bar-row">
                      <span className="profit-bar-cat">{c.category}</span>
                      <div className="profit-bar-track" style={{ background: "rgba(100,116,139,0.08)", borderRadius: 6, position: "relative", flex: 1, height: 24 }}>
                        <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 2, background: "#64748b" }} />
                        <div style={{
                          position: "absolute",
                          top: 3, bottom: 3,
                          background: positive ? "#10b981" : "#ef4444",
                          borderRadius: 5,
                          left: positive ? "50%" : undefined,
                          right: positive ? undefined : "50%",
                          width: `${Math.max(pct, 1.5)}%`,
                        }} />
                      </div>
                      <span className="profit-bar-val" style={{ color: positive ? "#047857" : "#dc2626" }}>
                        {positive ? "+" : "-"}{formatINR(Math.abs(c.profit))}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          ) : <p className="no-data">No data available</p>}
        </div>
      </div>
    </div>
  );
}

export default FinancialReports;