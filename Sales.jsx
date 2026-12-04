import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import { formatINR, inrTooltip } from "../utils/currency";
import { apiGet, apiFetch, authHeaders } from "../utils/api";
import { canDelete } from "../utils/role";
import ExportButtons from "../components/ExportButtons";

const COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"];

// "2026-09-30" -> "30 Sep 2026"
const fmtDay = (s) => {
  if (!s) return "";
  const [y, m, d] = String(s).slice(0, 10).split("-");
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d} ${MON[Number(m) - 1]} ${y}`;
};

// "2025-01" -> "Jan 2025"
const formatMonthLabel = (ym) => {
  if (!ym) return "";
  const [y, m] = String(ym).slice(0, 7).split("-").map(Number);
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${MON[m - 1]} ${y}`;
};

// Fill missing months with zero, sort chronologically, and compute MoM growth %.
// growth = ((curr - prev) / prev) * 100; when prev === 0, growth is 0 (no Infinity/NaN).
const processMonthlyData = (raw) => {
  if (!raw || raw.length === 0) return [];

  const dataMap = new Map();
  raw.forEach((r) => {
    const key = String(r.month).slice(0, 7);
    dataMap.set(key, {
      monthly_total: Number(r.monthly_total) || 0,
      transactions: Number(r.transactions) || 0,
    });
  });

  const sortedKeys = [...dataMap.keys()].sort();
  const start = sortedKeys[0];
  const end = sortedKeys[sortedKeys.length - 1];
  const [startY, startM] = start.split("-").map(Number);
  const [endY, endM] = end.split("-").map(Number);

  const processed = [];
  let cy = startY;
  let cm = startM;

  while (cy < endY || (cy === endY && cm <= endM)) {
    const key = `${cy}-${String(cm).padStart(2, "0")}`;
    const existing = dataMap.get(key);
    processed.push({
      month: key,
      monthLabel: formatMonthLabel(key),
      monthly_total: existing ? existing.monthly_total : 0,
      transactions: existing ? existing.transactions : 0,
    });
    if (cm === 12) { cm = 1; cy++; } else { cm++; }
  }

  processed.forEach((item, idx) => {
    if (idx === 0) {
      item.growth = 0;
    } else {
      const prev = processed[idx - 1].monthly_total;
      const curr = item.monthly_total;
      item.growth = prev === 0 ? 0 : ((curr - prev) / prev) * 100;
    }
  });

  return processed;
};

// Custom tooltip: shows month and revenue in ₹
const RevenueTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length > 0) {
    const data = payload[0].payload;
    return (
      <div style={{ padding: "8px 10px", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", minWidth: "140px" }}>
        <div style={{ fontWeight: 600, color: "#1e293b", marginBottom: "4px" }}>{label}</div>
        <div style={{ color: "#475569", fontSize: "0.9rem" }}>Revenue: {formatINR(data.monthly_total)}</div>
        <div style={{ color: "#475569", fontSize: "0.9rem" }}>Transactions: {data.transactions}</div>
      </div>
    );
  }
  return null;
};

// Custom tooltip: shows month, revenue, and growth percentage
const GrowthTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length > 0) {
    const data = payload[0].payload;
    return (
      <div style={{ padding: "8px 10px", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", minWidth: "160px" }}>
        <div style={{ fontWeight: 600, color: "#1e293b", marginBottom: "4px" }}>{label}</div>
        <div style={{ color: "#475569", fontSize: "0.9rem" }}>Revenue: {formatINR(data.monthly_total)}</div>
        <div style={{ color: data.growth >= 0 ? "#047857" : "#dc2626", fontSize: "0.9rem", fontWeight: 600 }}>Growth: {data.growth.toFixed(1)}%</div>
      </div>
    );
  }
  return null;
};

function Sales() {
  const [sales, setSales] = useState([]);
  const [rangeData, setRangeData] = useState(null);
  const [monthlySales, setMonthlySales] = useState([]);
  const [processedMonthly, setProcessedMonthly] = useState([]);
  const [productWise, setProductWise] = useState([]);
  const [range, setRange] = useState("30");
  const [rangeLoading, setRangeLoading] = useState(false);
  const [page, setPage] = useState(1);
  // Monotonic request id: a slow response for an older tab must never
  // overwrite the chart after the user has switched ranges.
  const rangeReq = useRef(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const viewParam = searchParams.get("view");
  // Derive the active section from the URL instead of mirroring it in state.
  // That way ?view=summary is known on the first render, so the heavy sales
  // history request is skipped unless it is actually needed.
  const tab = ["history", "summary", "monthly", "product"].includes(viewParam) ? viewParam : null;
  const headers = { "Content-Type": "application/json", ...authHeaders() };

  const fetchAux = () => {
    apiGet("/api/sales/monthly").then(setMonthlySales).catch(() => {});
    apiGet("/api/sales/product-wise").then(setProductWise).catch(() => {});
  };

  const fetchAll = () => {
    apiGet("/api/sales").then(setSales).catch(() => {});
    fetchAux();
  };

  // Process monthly sales: fill missing months with zero, sort chronologically,
  // and compute month-to-month growth %. Re-runs whenever new data arrives.
  useEffect(() => {
    setProcessedMonthly(processMonthlyData(monthlySales));
  }, [monthlySales]);

  const fetchRange = (r) => {
    setRange(r);
    setRangeLoading(true);
    const reqId = ++rangeReq.current;
    apiGet(`/api/sales/range?range=${r}`)
      .then((d) => {
        if (reqId === rangeReq.current) setRangeData(d);
      })
      .catch(() => {})
      .finally(() => {
        if (reqId === rangeReq.current) setRangeLoading(false);
      });
  };

  useEffect(() => {
    fetchAux();
  }, []);

  // The full history is only needed for the History tab and for the section
  // card count. Loading it on the Summary tab delayed every chart by ~2s.
  useEffect(() => {
    if (tab === "history" || tab === null) {
      apiGet("/api/sales").then(setSales).catch(() => {});
    }
    setPage(1);
  }, [tab]);

  // Load the range data whenever the Range Summary section is opened (via the
  // sidebar or the cards). Doing it here — and not only on mount — means the
  // charts still render if the first request failed while the backend was down.
  useEffect(() => {
    if (tab === "summary") fetchRange(range);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const openSection = (t) => {
    setSearchParams(t ? { view: t } : {});
  };

  const handleDeleteSale = async (id) => {
    if (!confirm("Delete this sale? Stock will be restored.")) return;
    try {
      await apiFetch(`/api/sales/${id}`, { method: "DELETE", headers }, { retries: 1 });
      fetchAll();
      fetchRange(range);
    } catch {
      alert("Failed to delete sale");
    }
  };

  const switchTab = (t) => {
    openSection(t);
  };

  const rangeLabel = { "7": "Last 7 Days", "30": "Last 30 Days", "90": "Last 90 Days", "12m": "Last 12 Months" };

  // Rendering every sale (thousands of rows) froze the History tab. Show a
  // page at a time; the full array is still exported by Export PDF/Excel.
  const PAGE_SIZE = 100;
  const totalPages = Math.max(1, Math.ceil(sales.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = sales.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const sections = [
    { key: "history", title: "Sales History", desc: "Every sale with date, product, brand and customer", stat: `${sales.length} transactions` },
    { key: "summary", title: "Range Summary", desc: "Totals and trends for 7 / 30 / 90 days and 12 months", stat: formatINR(rangeData?.summary?.total_sales) },
    { key: "monthly", title: "Monthly Report", desc: "Month-wise revenue and transaction counts", stat: `${monthlySales.length} months` },
    { key: "product", title: "Product-wise", desc: "Revenue and quantity sold per product", stat: `${productWise.length} products` },
  ];

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <h1 style={{ margin: 0 }}>Sales Analysis</h1>
        {tab && (
        <ExportButtons
          title={tab === "history" ? "Sales History" : tab === "summary" ? "Sales Range Summary" : tab === "monthly" ? "Monthly Sales Report" : "Product-wise Sales"}
          head={tab === "history" ? ["Date", "Product", "Brand", "Qty", "Price", "Total", "Customer"] : tab === "summary" ? ["Product", "Qty", "Revenue"] : tab === "monthly" ? ["Month", "Total Sales", "Transactions"] : ["Product", "Qty", "Revenue"]}
          body={tab === "history" ? sales.map((x) => [x.sale_date, x.product_name, x.brand || "", x.quantity, x.sale_price, x.total, x.customer_name || ""]) : tab === "summary" ? (rangeData?.products || []).map((x) => [x.product_name, x.qty, x.revenue]) : tab === "monthly" ? monthlySales.map((x) => [x.month, x.monthly_total, x.transactions]) : productWise.map((x) => [x.product_name, x.total_qty, x.total_revenue])}
        />
        )}
      </div>
      {!tab ? (
        <div className="kpi-grid" style={{ marginTop: "20px" }}>
          {sections.map((sec) => (
            <div key={sec.key} className="kpi-card" onClick={() => switchTab(sec.key)}
              style={{ cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
              <div>
                <h4>{sec.title}</h4>
                <p style={{ color: "#64748b", fontSize: "0.85rem", margin: "4px 0" }}>{sec.desc}</p>
                <p className="kpi-value" style={{ fontSize: "1.1rem" }}>{sec.stat}</p>
              </div>
              <span style={{ fontSize: "1.8rem", color: "#2563eb" }}>›</span>
            </div>
          ))}
        </div>
      ) : (
      <>
      {tab === "history" && (
        <>
          <table className="data-table">
            <thead><tr><th>Date</th><th>Product</th><th>Brand</th><th>Qty</th><th>Price</th><th>Total</th><th>Customer</th><th>Action</th></tr></thead>
            <tbody>{pageRows.map((s) => <tr key={s.id}>
              <td>{s.sale_date}</td><td>{s.product_name}</td><td>{s.brand || "—"}</td><td>{s.quantity}</td><td>{formatINR(s.sale_price)}</td><td>{formatINR(s.total)}</td><td>{s.customer_name || "-"}</td>
              <td>{canDelete() ? <button className="btn btn-sm btn-danger" onClick={() => handleDeleteSale(s.id)}>Delete</button> : <span style={{ color: "#94a3b8" }}>—</span>}</td>
            </tr>)}</tbody>
          </table>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", marginTop: "14px", flexWrap: "wrap" }}>
            <span style={{ color: "#64748b", fontSize: "0.9rem" }}>
              Showing {sales.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, sales.length)} of {sales.length}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button className="btn btn-sm btn-secondary" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
              <span style={{ color: "#475569", fontSize: "0.9rem" }}>Page {currentPage} / {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button>
            </div>
          </div>
        </>
      )}

      {tab === "summary" && (
        <div>
          <div className="range-buttons">
            {["7", "30", "90", "12m"].map((r) => (
              <button key={r} className={`btn ${range === r ? "btn-primary" : "btn-secondary"}`} onClick={() => fetchRange(r)}>
                {rangeLabel[r]}
              </button>
            ))}
            {rangeLoading && <span style={{ alignSelf: "center", color: "#64748b", fontSize: "0.85rem" }}>Updating…</span>}
          </div>

          {rangeData && (
            <>
              <div className="kpi-grid" style={{ marginTop: "16px" }}>
                <div className="kpi-card">
                  <h4>Total Sales</h4>
                  <p className="kpi-value">{formatINR(rangeData.summary?.total_sales)}</p>
                </div>
                <div className="kpi-card">
                  <h4>Transactions</h4>
                  <p className="kpi-value">{rangeData.summary?.transactions || 0}</p>
                </div>
                <div className="kpi-card">
                  <h4>Avg Sale</h4>
                  <p className="kpi-value">{formatINR(rangeData.summary?.avg_sale)}</p>
                </div>
                <div className="kpi-card">
                  <h4>Products Sold</h4>
                  <p className="kpi-value">{rangeData.products?.length || 0}</p>
                </div>
                <div className="kpi-card">
                  <h4>{rangeData.granularity === "month" ? "Months with Sales" : "Days with Sales"}</h4>
                  <p className="kpi-value">{(rangeData.series || []).filter((s) => Number(s.total) > 0).length}</p>
                </div>
              </div>

              <div className="charts-grid" style={{ marginTop: "24px" }}>
                <div className="chart-card full-width">
                  <h3>
                    {rangeData.granularity === "month" ? "Monthly" : "Daily"} Sales &mdash; {rangeLabel[rangeData.range || range]}
                    <span style={{ display: "block", fontSize: "0.78rem", fontWeight: 400, color: "#64748b", marginTop: "2px" }}>
                      {fmtDay(rangeData.from)} &rarr; {fmtDay(rangeData.to)}
                    </span>
                  </h3>
                  {rangeData.series?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={320}>
                      <BarChart data={rangeData.series}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                        <YAxis tickFormatter={(v) => "₹" + Number(v).toLocaleString("en-IN")} width={70} />
                        <Tooltip formatter={inrTooltip} />
                        <Bar dataKey="total" fill="#4f46e5" name="Sales" radius={[4, 4, 0, 0]} minPointSize={3} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="no-data">No sales in this range</p>}
                </div>

                <div className="chart-card">
                  <h3>Product Breakdown</h3>
                  {rangeData.products?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie data={rangeData.products.slice(0, 8)} dataKey="revenue" nameKey="product_name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          {rangeData.products.slice(0, 8).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={inrTooltip} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <p className="no-data">No data</p>}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "monthly" && (
        <div>
          <h3>Monthly Sales Report</h3>
          <div className="charts-grid" style={{ marginTop: "16px" }}>
            <div className="chart-card full-width">
              <h3>Monthly Revenue</h3>
              {processedMonthly.length > 0 ? (
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={processedMonthly}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={(v) => "₹" + Number(v).toLocaleString("en-IN")} width={70} />
                    <Tooltip content={RevenueTooltip} />
                    <Bar dataKey="monthly_total" fill="#4f46e5" name="Monthly Sales" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="no-data">No monthly data</p>}
            </div>
            <div className="chart-card full-width">
              <h3>Growth Trend (Month-over-Month)</h3>
              {processedMonthly.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={processedMonthly}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={(v) => v + "%"} width={70} />
                    <Tooltip content={GrowthTooltip} />
                    <Line type="monotone" dataKey="growth" stroke="#10b981" strokeWidth={2} name="MoM Growth %" dot={{ r: 4, fill: "#10b981" }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <p className="no-data">No data</p>}
            </div>
          </div>
          <table className="data-table" style={{ marginTop: "20px" }}>
            <thead>
              <tr><th>Month</th><th>Total Sales</th><th>Transactions</th></tr>
            </thead>
            <tbody>
              {processedMonthly.map((m, i) => (
                <tr key={i}>
                  <td>{m.monthLabel}</td>
                  <td>{formatINR(m.monthly_total)}</td>
                  <td>{m.transactions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "product" && (
        <div>
          <h3>Product-wise Sales</h3>
          <div className="charts-grid" style={{ marginTop: "16px" }}>
            <div className="chart-card full-width">
              <h3>Revenue by Product</h3>
              {productWise.length > 0 ? (
                <ResponsiveContainer width="100%" height={Math.max(350, productWise.length * 38)}>
                  <BarChart data={productWise} layout="vertical" margin={{ left: 10, right: 30, top: 5, bottom: 5 }} barCategoryGap="25%">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="product_name" type="category" tick={{ fontSize: 12 }} width={170} />
                    <Tooltip formatter={inrTooltip} />
                    <Bar dataKey="total_revenue" fill="#8b5cf6" name="Revenue" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="no-data">No product data</p>}
            </div>
            <div className="chart-card full-width">
              <h3>Quantity Sold by Product</h3>
              {productWise.length > 0 ? (
                <ResponsiveContainer width="100%" height={Math.max(300, productWise.length * 38)}>
                  <BarChart data={productWise} layout="vertical" margin={{ left: 10, right: 30, top: 5, bottom: 5 }} barCategoryGap="25%">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis dataKey="product_name" type="category" tick={{ fontSize: 12 }} width={170} />
                    <Tooltip />
                    <Bar dataKey="total_qty" fill="#06b6d4" name="Quantity" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="no-data">No data</p>}
            </div>
          </div>
          <table className="data-table" style={{ marginTop: "20px" }}>
            <thead><tr><th>Product</th><th>Total Qty Sold</th><th>Total Revenue</th></tr></thead>
            <tbody>{productWise.map((p, i) => <tr key={i}><td>{p.product_name}</td><td>{p.total_qty}</td><td>{formatINR(p.total_revenue)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      </>
      )}
    </div>
  );
}

export default Sales;
