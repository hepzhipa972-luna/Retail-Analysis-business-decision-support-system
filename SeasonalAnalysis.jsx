import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { formatINR, inrTooltip } from "../utils/currency";
import { apiGet, apiFetch, authHeaders } from "../utils/api";
import ExportButtons from "../components/ExportButtons";

const COLORS = ["#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];
const SEASON_COLORS = { Summer: "#ef4444", Monsoon: "#3b82f6", Winter: "#6366f1" };
const SEASON_ICONS = { Summer: "\u2600\ufe0f", Monsoon: "\ud83c\udf27\ufe0f", Winter: "\u2744\ufe0f" };
const SEASON_MONTHS = {
  Summer: "March \u2013 May",
  Monsoon: "June \u2013 September",
  Winter: "October \u2013 February",
};

function SeasonalAnalysis() {
  const [data, setData] = useState({ seasons: [], festivals: [] });
  const [loading, setLoading] = useState(false);
  const [seeded, setSeeded] = useState(false);
  const [searchParams] = useSearchParams();
  const seasonParam = searchParams.get("season");
  const [selectedSeason, setSelectedSeason] = useState(seasonParam);
  const [expandedFestivals, setExpandedFestivals] = useState({});
  const headers = { "Content-Type": "application/json", ...authHeaders() };

  const fetchData = async () => {
    setLoading(true);
    try {
      const d = await apiGet("/api/sales/seasonal");
      setData(d);
    } catch {
      setData({ seasons: [], festivals: [] });
    } finally {
      setLoading(false);
    }
  };

  const seedData = async () => {
    try {
      const d = await apiFetch("/api/sales/seed-seasonal", { method: "POST", headers }, { retries: 1 });
      setSeeded(true);
      if (d.success) {
        alert(d.message || "Seasonal data seeded!");
        fetchData();
      }
    } catch {
      alert("Failed to seed data");
    }
  };

  useEffect(() => { fetchData(); }, []);

  const totalSales = data.seasons?.reduce((s, d) => s + d.total_sales, 0) || 0;
  const topFestival = data.festivals?.length > 0 ? data.festivals[0] : null;

  const seasonChartData = (data.seasons || []).map((s) => ({
    season: s.season,
    total_sales: s.total_sales,
    percentage: totalSales > 0 ? ((s.total_sales / totalSales) * 100).toFixed(1) : 0,
  }));

  const festivalChartData = (data.festivals || []).map((f) => ({
    festival: f.festival,
    total_sales: f.total_sales,
  }));

  const toggleFestival = (name) => {
    setExpandedFestivals((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const renderProductChart = (products, title) => {
    if (!products || products.length === 0) return <p className="no-data">No product data</p>;
    return (
      <div className="chart-card">
        <h3>{title}</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={products.slice(0, 8)}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" interval={0} tick={{ fill: "#475569", fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
            <YAxis tick={{ fill: "#475569" }} />
            <Tooltip formatter={inrTooltip} contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
            <Bar dataKey="revenue" fill="#4f46e5" name="Revenue" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  if (loading) return <div className="page"><h1>Seasonal Analysis</h1><p>Loading...</p></div>;

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <h1 style={{ margin: 0 }}>Seasonal Analysis</h1>
        <ExportButtons
          title="Seasonal Report"
          head={["Season", "Total Sales", "Products"]}
          body={(data.seasons || []).map((x) => [x.season, x.total_sales, (x.products || []).length])}
        />
      </div>

      {seasonParam && data.seasons?.some((s) => s.season === seasonParam) && (
        <div className="alert" style={{ background: "rgba(37,99,235,0.08)", border: "1px solid rgba(59,130,246,0.3)", color: "#1e40af" }}>
          Showing: <strong>{seasonParam}</strong> ({SEASON_MONTHS[seasonParam]}) - <a href="/dashboard/seasonal" style={{ color: "#1e40af" }}>Show all seasons</a>
        </div>
      )}
      

      {(data.seasons || []).length === 0 && (
        <div className="kpi-card" style={{ marginBottom: "20px" }}>
          <p>No seasonal data found. Click below to generate 12 months of realistic seasonal data.</p>
          <button className="btn btn-primary" onClick={seedData} style={{ marginTop: "8px" }}>
            {seeded ? "Seeded!" : "Generate Seasonal Data (2025-2026)"}
          </button>
        </div>
      )}

      {(data.seasons || []).length > 0 && (
        <>
          {/* KPI CARDS with month ranges */}
          <div className="kpi-grid" style={{ marginBottom: "24px" }}>
            {data.seasons.map((s) => (
              <div key={s.season} className={`kpi-card ${selectedSeason === s.season ? "kpi-active" : ""}`}
                style={{ cursor: "pointer", borderLeft: `4px solid ${SEASON_COLORS[s.season]}` }}
                onClick={() => setSelectedSeason(selectedSeason === s.season ? null : s.season)}>
                <h4>{SEASON_ICONS[s.season]} {s.season}</h4>
                <p className="kpi-month">{SEASON_MONTHS[s.season]}</p>
                <p className="kpi-value">{formatINR(s.total_sales)}</p>
                <p className="kpi-sub">{s.products?.length || 0} products</p>
              </div>
            ))}
          </div>

          {/* SINGLE PIE CHART - Season Sales Share (click slice to filter) */}
          <div className="charts-grid" style={{ marginBottom: "24px" }}>
            <div className="chart-card full-width">
              <h3>Season Sales Share <span style={{ fontSize: "0.8rem", color: "#94a3b8", fontWeight: 400 }}>(click slice to show products)</span></h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={seasonChartData}
                    dataKey="total_sales"
                    nameKey="season"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ season, percent }) => `${season} ${(percent * 100).toFixed(0)}%`}
                    onClick={(_, payload) => {
                      if (payload && payload.payload) {
                        setSelectedSeason(selectedSeason === payload.payload.season ? null : payload.payload.season);
                      }
                    }}
                  >
                    {seasonChartData.map((entry) => (
                      <Cell key={entry.season} fill={SEASON_COLORS[entry.season]} style={{ cursor: "pointer" }} />
                    ))}
                  </Pie>
                  <Tooltip formatter={inrTooltip} contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} labelStyle={{ color: "#111827" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ALL SEASONS PRODUCT CHARTS removed per user request */}

          {/* SEASONAL PRODUCT BAR CHARTS - one per season, show month range on X-axis */}
          <div style={{ marginTop: "32px" }}>
            <h2>Top Products by Season</h2>
            <div className="charts-grid" style={{ marginTop: "12px" }}>
              {data.seasons.map((s) => (
                <div key={s.season} className="chart-card">
                  <h3 style={{ color: SEASON_COLORS[s.season] }}>
                    {SEASON_ICONS[s.season]} {s.season} 
                    <span style={{ color: "#64748b", fontSize: "0.8rem", fontWeight: 400 }}>({SEASON_MONTHS[s.season]})</span>
                  </h3>
                  {s.products?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={s.products.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="name" 
                          interval={0} 
                          tick={{ fill: "#475569", fontSize: 9 }}
                          angle={-30}
                          textAnchor="end"
                          height={55}
                        />
                        <YAxis tick={{ fill: "#475569" }} />
                        <Tooltip 
                          formatter={(v, name) => [formatINR(v), name === "revenue" ? "Revenue" : name]} 
                          contentStyle={{ color: "#111827", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8 }} 
                          labelStyle={{ color: "#111827" }} 
                        />
                        <Bar dataKey="revenue" fill={SEASON_COLORS[s.season]} radius={[4, 4, 0, 0]} name="Revenue" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="no-data">No data</p>}
                </div>
              ))}
            </div>
          </div>

          {/* SELECTED SEASON - ALL PRODUCTS LIST */}
          {selectedSeason && (
            <div style={{ marginTop: "32px" }}>
              <h2>{SEASON_ICONS[selectedSeason]} {selectedSeason} - All Products ({SEASON_MONTHS[selectedSeason]})</h2>
              <p style={{ color: "#64748b", marginBottom: "16px" }}>
                Showing all {data.seasons.find((s) => s.season === selectedSeason)?.products?.length || 0} products for {selectedSeason}
              </p>
              <div className="data-table-wrapper" style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: "60px" }}>#</th>
                      <th>Product Name</th>
                      <th style={{ textAlign: "right", width: "180px" }}>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.seasons.find((s) => s.season === selectedSeason)?.products || []).map((p, i) => (
                      <tr key={p.name}>
                        <td style={{ textAlign: "center" }}>{i + 1}</td>
                        <td>{p.name}</td>
                        <td style={{ textAlign: "right" }}>{formatINR(p.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* FESTIVAL SECTION - numbers + arrow expand */}
          {(data.festivals || []).length > 0 && (
            <div style={{ marginTop: "32px" }}>
              <h2>Festival Analysis</h2>
              

              <div className="charts-grid" style={{ marginTop: "12px" }}>
                <div className="chart-card full-width">
                  <h3>Festival Sales Comparison</h3>
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={festivalChartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="festival" type="category" width={130} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={inrTooltip} />
                      <Bar dataKey="total_sales" fill="#f59e0b" name="Total Sales" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Festival rows: total number only, arrow reveals products */}
              <div className="festival-list" style={{ marginTop: "20px" }}>
                {data.festivals.map((f) => {
                  const expanded = !!expandedFestivals[f.festival];
                  return (
                    <div key={f.festival} className="festival-row">
                      <div className="festival-row-header" onClick={() => toggleFestival(f.festival)}>
                        <span className={`festival-arrow ${expanded ? "open" : ""}`}>&#9662;</span>
                        <span className="festival-name">{f.festival}</span>
                        <span className="festival-count">{f.products?.length || 0} products</span>
                        <span className="festival-total">{formatINR(f.total_sales)}</span>
                      </div>
                      {expanded && (
                        <div className="festival-products">
                          {(f.products || []).map((p, i) => (
                            <div key={i} className="festival-product-line">
                              <span>{i + 1}. {p.name}</span>
                              <span>{formatINR(p.revenue)}</span>
                            </div>
                          ))}
                          {(!f.products || f.products.length === 0) && <p className="no-data">No product data</p>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default SeasonalAnalysis;