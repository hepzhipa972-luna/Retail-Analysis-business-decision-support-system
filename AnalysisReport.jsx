import { useState, useEffect } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { formatINR, inrTooltip } from "../utils/currency";
import { apiGet } from "../utils/api";

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#60a5fa", "#8b5cf6"];

function AnalysisReport() {
  const [data, setData] = useState({ kpi: {}, topProducts: [], categoryWise: [], monthly: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet("/api/analysis/report")
      .then(setData)
      .catch((e) => { if (e.status === 401) window.location.href = "/login"; })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading"><div className="loader"></div>Generating Analysis Report...</div>;

  const k = data.kpi || {};

  return (
    <div className="page">
      <h1>Analysis Report</h1>
      <p className="page-desc">Holistic business performance summary</p>

      <div className="kpi-grid">
        <div className="kpi-card" style={{ borderTop: "4px solid #2563eb" }}><h4>Total Revenue</h4><p className="kpi-value" style={{ color: "#1e40af" }}>{formatINR(k.revenue)}</p></div>
        <div className="kpi-card" style={{ borderTop: "4px solid #10b981" }}><h4>Transactions</h4><p className="kpi-value">{k.transactions}</p></div>
        <div className="kpi-card" style={{ borderTop: "4px solid #f59e0b" }}><h4>Products</h4><p className="kpi-value">{k.totalProducts}</p></div>
        <div className="kpi-card" style={{ borderTop: "4px solid #8b5cf6" }}><h4>Stock Units</h4><p className="kpi-value">{k.totalStock}</p></div>
        <div className="kpi-card" style={{ borderTop: "4px solid #ec4899" }}><h4>Customers</h4><p className="kpi-value">{k.customers}</p></div>
        <div className="kpi-card" style={{ borderTop: "4px solid #ef4444" }}><h4>Low Stock</h4><p className="kpi-value" style={{ color: "#dc2626" }}>{k.lowStock}</p></div>
      </div>

      <div className="charts-grid">
        <div className="chart-card full-width">
          <h3>Revenue over Time</h3>
          {data.monthly.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.monthly}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={inrTooltip} />
                <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="no-data">No monthly data</p>}
        </div>

        <div className="chart-card">
          <h3>Top Products</h3>
          {data.topProducts.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.topProducts}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={inrTooltip} />
                <Bar dataKey="revenue" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="no-data">No data available</p>}
        </div>

        <div className="chart-card">
          <h3>Category Revenue Share</h3>
          {data.categoryWise.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={data.categoryWise} dataKey="revenue" nameKey="category" cx="50%" cy="50%" outerRadius={100} label>
                  {data.categoryWise.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={inrTooltip} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="no-data">No data available</p>}
        </div>
      </div>
    </div>
  );
}

export default AnalysisReport;