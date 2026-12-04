import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area } from "recharts";
import { formatINR, inrTooltip } from "../utils/currency";
import { apiGet } from "../utils/api";

const COLORS = ["#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];
const TICK_FILL = "#475569";

function AnimatedCounter({ target, prefix = "", suffix = "" }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const num = parseFloat(target) || 0;
    if (num === 0) { setCount(0); return; }
    let start = 0;
    const duration = 2000;
    const stepTime = 16;
    const steps = duration / stepTime;
    const increment = num / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= num) { setCount(num); clearInterval(timer); }
      else { setCount(Math.floor(current)); }
    }, stepTime);
    return () => clearInterval(timer);
  }, [target]);

  return <span ref={ref}>{prefix}{count.toLocaleString("en-IN")}{suffix}</span>;
}

function Dashboard() {
  const [data, setData] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [monthlySales, setMonthlySales] = useState([]);
  const [segments, setSegments] = useState([]);
  const [seasons, setSeasons] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    apiGet("/api/analytics/dashboard")
      .then((d) => { setData(d); setTimeout(() => setLoaded(true), 100); })
      .catch(() => { setData({ totalSales: 0, totalProducts: 0, totalStock: 0, lowStock: 0, topProducts: [], lowSelling: [] }); setLoaded(true); });
    apiGet("/api/sales/monthly?months=12")
      .then((rows) => {
        const arr = Array.isArray(rows) ? rows : rows.monthly || [];
        setMonthlySales([...arr].reverse());
      })
      .catch(() => {});
    apiGet("/api/customers")
      .then((d) => setSegments(Array.isArray(d.segments) ? d.segments : []))
      .catch(() => {});
    apiGet("/api/sales/seasonal")
      .then((d) => setSeasons(Array.isArray(d.seasons) ? d.seasons : []))
      .catch(() => {});
  }, []);

  if (!data) return <div className="page-loading"><div className="loader"></div>Loading Dashboard...</div>;

  const stock = data.totalStock || 0;
  const lowStock = data.lowStock || 0;
  const outOfStock = data.outOfStock || 0;
  const pieData = [
    { name: "In Stock", value: Math.max(0, stock - lowStock - outOfStock) },
    { name: "Low Stock", value: lowStock },
    { name: "Out of Stock", value: outOfStock },
  ];

  const goToInventory = (name) => {
    const status = name === "In Stock" ? "in-stock" : name === "Low Stock" ? "low" : "out";
    navigate(`/dashboard/inventory?status=${status}`);
  };

  return (
    <div className="dashboard-animated">
      {/* Floating background icons */}
      <div className="dashboard-bg-icons">
        <span className="float-icon" style={{ top: "5%", left: "8%", animationDelay: "0s" }}>📊</span>
        <span className="float-icon" style={{ top: "15%", right: "12%", animationDelay: "1s" }}>🛒</span>
        <span className="float-icon" style={{ top: "45%", left: "5%", animationDelay: "2s" }}>📦</span>
        <span className="float-icon" style={{ top: "70%", right: "8%", animationDelay: "3s" }}>💰</span>
        <span className="float-icon" style={{ top: "85%", left: "15%", animationDelay: "4s" }}>📈</span>
        <span className="float-icon" style={{ top: "30%", right: "5%", animationDelay: "0.5s" }}>🏪</span>
        <span className="float-icon" style={{ top: "60%", left: "10%", animationDelay: "2.5s" }}>🧾</span>
        <span className="float-icon" style={{ top: "90%", right: "20%", animationDelay: "1.5s" }}>🍎</span>
      </div>

      <div className="page">
        <h1 className={`fade-in ${loaded ? "visible" : ""}`}>Dashboard Overview</h1>

        {/* KPI Cards */}
        <div className="kpi-grid">
          <div className={`kpi-card slide-up ${loaded ? "visible" : ""}`} style={{ borderTop: "4px solid #10b981", animationDelay: "0.1s" }}>
            <div className="kpi-icon" style={{ background: "#ecfdf5" }}>💰</div>
            <h4>Total Sales</h4>
            <p className="kpi-value" style={{ color: "#10b981" }}><AnimatedCounter target={data.totalSales} prefix="₹" /></p>
            <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: "85%", background: "#10b981" }}></div></div>
          </div>

          <div className={`kpi-card slide-up ${loaded ? "visible" : ""}`} style={{ borderTop: "4px solid #06b6d4", animationDelay: "0.2s" }}>
            <div className="kpi-icon" style={{ background: "#ecfeff" }}>📦</div>
            <h4>Total Products</h4>
            <p className="kpi-value" style={{ color: "#06b6d4" }}><AnimatedCounter target={data.totalProducts} /></p>
            <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: "70%", background: "#06b6d4" }}></div></div>
          </div>

          <div className={`kpi-card slide-up ${loaded ? "visible" : ""}`} style={{ borderTop: "4px solid #10b981", animationDelay: "0.3s" }}>
            <div className="kpi-icon" style={{ background: "#ecfdf5" }}>🏪</div>
            <h4>Available Stock</h4>
            <p className="kpi-value" style={{ color: "#10b981" }}><AnimatedCounter target={data.totalStock} /></p>
            <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: "90%", background: "#10b981" }}></div></div>
          </div>

          <div className={`kpi-card slide-up ${loaded ? "visible" : ""}`} style={{ borderTop: "4px solid #ef4444", animationDelay: "0.4s" }}>
            <div className="kpi-icon pulse" style={{ background: "#fef2f2" }}>⚠️</div>
            <h4>Low Stock Alerts</h4>
            <p className="kpi-value" style={{ color: "#ef4444" }}><AnimatedCounter target={data.lowStock} /></p>
            <div className="kpi-bar"><div className="kpi-bar-fill danger" style={{ width: `${Math.min(100, (data.lowStock || 0) * 10)}%`, background: "#ef4444" }}></div></div>
          </div>

          <div className={`kpi-card slide-up ${loaded ? "visible" : ""}`} style={{ borderTop: "4px solid #7c3aed", animationDelay: "0.5s" }}>
            <div className="kpi-icon pulse" style={{ background: "#f5f3ff" }}>🚫</div>
            <h4>Out of Stock Alerts</h4>
            <p className="kpi-value" style={{ color: "#7c3aed" }}><AnimatedCounter target={data.outOfStock} /></p>
            <div className="kpi-bar"><div className="kpi-bar-fill danger" style={{ width: `${Math.min(100, (data.outOfStock || 0) * 15)}%`, background: "#7c3aed" }}></div></div>
          </div>
        </div>

        {/* Charts */}
        <div className="charts-grid">
          <div className={`chart-card zoom-in ${loaded ? "visible" : ""}`} style={{ animationDelay: "0.5s" }}>
            <h3>📊 Top Selling Products</h3>
            {data.topProducts?.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.topProducts} animationDuration={2000} margin={{ top: 10, right: 20, bottom: 60, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="product_name" interval={0} tick={{ fill: "#475569", fontSize: 11 }} angle={-20} textAnchor="end" height={70} />
                  <YAxis tick={{ fill: "#475569", fontSize: 11 }} />
                  <Tooltip formatter={inrTooltip} contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
                  <Bar dataKey="revenue" radius={[8, 8, 0, 0]}>
                    {data.topProducts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="no-data">No sales data yet</p>}
          </div>

          <div className={`chart-card zoom-in ${loaded ? "visible" : ""}`} style={{ animationDelay: "0.6s" }}>
            <h3>📉 Low Selling Products</h3>
            {data.lowSelling?.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.lowSelling} animationDuration={2000} margin={{ top: 10, right: 20, bottom: 60, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="product_name" interval={0} tick={{ fill: "#475569", fontSize: 11 }} angle={-20} textAnchor="end" height={70} />
                  <YAxis tick={{ fill: "#475569", fontSize: 11 }} />
                  <Tooltip formatter={inrTooltip} contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
                  <Bar dataKey="revenue" fill="#ef4444" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="no-data">No data available</p>}
          </div>

          <div className={`chart-card zoom-in ${loaded ? "visible" : ""}`} style={{ animationDelay: "0.7s" }}>
            <h3>🥧 Stock Distribution <span style={{ fontSize: "0.8rem", color: "#94a3b8", fontWeight: 400 }}>(click slice to view)</span></h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart animationDuration={2000}>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                  <Cell fill="#10b981" onClick={() => goToInventory("In Stock")} style={{ cursor: "pointer" }} />
                  <Cell fill="#f59e0b" onClick={() => goToInventory("Low Stock")} style={{ cursor: "pointer" }} />
                  <Cell fill="#ef4444" onClick={() => goToInventory("Out of Stock")} style={{ cursor: "pointer" }} />
                </Pie>
                <Tooltip contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className={`chart-card zoom-in ${loaded ? "visible" : ""}`} style={{ animationDelay: "0.8s" }}>
            <h3>📈 Revenue Trend</h3>
            {data.topProducts?.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={data.topProducts} animationDuration={2000} margin={{ top: 10, right: 20, bottom: 60, left: 10 }}>
                  <defs><linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/><stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="product_name" interval={0} tick={{ fill: "#475569", fontSize: 11 }} angle={-20} textAnchor="end" height={70} />
                  <YAxis tick={{ fill: "#475569", fontSize: 11 }} />
                  <Tooltip formatter={inrTooltip} contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
                  <Area type="monotone" dataKey="revenue" stroke="#4f46e5" fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <p className="no-data">No trend data</p>}
          </div>

          {/* SALE CHART - last 12 months, click -> Sale Analysis */}
          <div className={`chart-card zoom-in ${loaded ? "visible" : ""}`} style={{ animationDelay: "0.9s", cursor: "pointer" }} onClick={() => navigate("/dashboard/sales")}>
            <h3>💰 Last 12 Months Sales <span style={{ fontSize: "0.8rem", color: "#94a3b8", fontWeight: 400 }}>(click for Sale Analysis)</span></h3>
            {monthlySales.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthlySales} margin={{ top: 10, right: 20, bottom: 50, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" interval={0} tick={{ fill: "#475569", fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
                  <YAxis tick={{ fill: "#475569", fontSize: 11 }} />
                  <Tooltip formatter={inrTooltip} contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
                  <Bar dataKey="monthly_total" name="Monthly Sales" radius={[6, 6, 0, 0]}>
                    {monthlySales.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="no-data">No monthly data</p>}
          </div>

          {/* CUSTOMER SEGMENT ROUND CHART - click segment -> Customer page filtered */}
          <div className={`chart-card zoom-in ${loaded ? "visible" : ""}`} style={{ animationDelay: "1.0s" }}>
            <h3>👥 Customer Segments <span style={{ fontSize: "0.8rem", color: "#94a3b8", fontWeight: 400 }}>(click slice to filter)</span></h3>
            {segments.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart animationDuration={2000}>
                  <Pie data={segments} dataKey="count" nameKey="segment" cx="50%" cy="50%" outerRadius={95} label>
                    <Cell fill="#f59e0b" onClick={() => navigate("/dashboard/customers?segment=VIP")} style={{ cursor: "pointer" }} />
                    <Cell fill="#2563eb" onClick={() => navigate("/dashboard/customers?segment=Regular")} style={{ cursor: "pointer" }} />
                    <Cell fill="#94a3b8" onClick={() => navigate("/dashboard/customers?segment=Occasional")} style={{ cursor: "pointer" }} />
                  </Pie>
                  <Tooltip contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="no-data">No customer data</p>}
          </div>

          {/* SEASONAL ROUND CHART - click season -> Seasonal page */}
          <div className={`chart-card zoom-in ${loaded ? "visible" : ""}`} style={{ animationDelay: "1.1s" }}>
            <h3>📅 Seasonal Sales <span style={{ fontSize: "0.8rem", color: "#94a3b8", fontWeight: 400 }}>(click slice to view products)</span></h3>
            {seasons.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart animationDuration={2000}>
                  <Pie data={seasons} dataKey="total_sales" nameKey="season" cx="50%" cy="50%" outerRadius={95} label>
                    <Cell fill="#ef4444" onClick={() => navigate("/dashboard/seasonal?season=Summer")} style={{ cursor: "pointer" }} />
                    <Cell fill="#3b82f6" onClick={() => navigate("/dashboard/seasonal?season=Monsoon")} style={{ cursor: "pointer" }} />
                    <Cell fill="#6366f1" onClick={() => navigate("/dashboard/seasonal?season=Winter")} style={{ cursor: "pointer" }} />
                  </Pie>
                  <Tooltip formatter={inrTooltip} contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="no-data">No seasonal data</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;