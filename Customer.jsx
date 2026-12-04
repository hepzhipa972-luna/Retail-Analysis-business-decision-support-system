import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { formatINR, inrTooltip } from "../utils/currency";
import { apiGet, apiFetch, authHeaders } from "../utils/api";
import { canDelete } from "../utils/role";
import ExportButtons from "../components/ExportButtons";

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#60a5fa", "#8b5cf6", "#ec4899"];

function Customer() {
  const [data, setData] = useState({ customers: [], summary: {}, segments: [] });
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const segmentFilter = searchParams.get("segment");
  const headers = { "Content-Type": "application/json", ...authHeaders() };

  const fetchData = () => {
    apiGet("/api/customers")
      .then(setData)
      .catch((e) => { if (e.status === 401) window.location.href = "/login"; });
  };

  useEffect(() => { fetchData(); }, []);

  const displayed = segmentFilter ? data.customers.filter((c) => c.segment === segmentFilter) : data.customers;

  const selectSegment = (seg) => navigate(`/dashboard/customers?segment=${seg}`);

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete customer "${name}"?`)) return;
    try {
      await apiFetch(`/api/customers/${id}`, { method: "DELETE", headers }, { retries: 1 });
      fetchData();
    } catch {
      alert("Failed to delete customer");
    }
  };

  const segmentColor = (seg) => (seg === "VIP" ? "#f59e0b" : seg === "Regular" ? "#2563eb" : "#94a3b8");
  const tagClass = (seg) => (seg === "VIP" ? "tag-vip" : seg === "Regular" ? "tag-regular" : "tag-occasional");

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ margin: 0 }}>Customer Analysis</h1>
          <p className="page-desc" style={{ margin: "4px 0 0" }}>Customer segmentation and lifetime value</p>
        </div>
        <ExportButtons
          title="Customer Report"
          head={["Name", "Brand", "Phone", "Email", "Total Spent", "Visits", "Segment"]}
          body={displayed.map((c) => [c.name, c.brand || "", c.phone, c.email, c.total_spent, c.visits, c.segment])}
        />
      </div>

      <div className="kpi-grid">
        <div className="kpi-card" style={{ borderTop: "4px solid #2563eb" }}>
          <h4>Total Customers</h4>
          <p className="kpi-value">{data.summary?.total_customers || 0}</p>
        </div>
        <div className="kpi-card" style={{ borderTop: "4px solid #10b981" }}>
          <h4>Lifetime Value</h4>
          <p className="kpi-value">{formatINR(data.summary?.lifetime_value)}</p>
        </div>
        <div className="kpi-card" style={{ borderTop: "4px solid #f59e0b" }}>
          <h4>Avg Spend / Customer</h4>
          <p className="kpi-value">{formatINR(data.summary?.avg_spend)}</p>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Customer Segments</h3>
          {data.segments.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={data.segments} dataKey="count" nameKey="segment" cx="50%" cy="50%" outerRadius={100} label={({ name, value }) => `${name} (${value})`}>
                  {data.segments.map((_, i) => (
                    <Cell
                      key={i}
                      fill={segmentColor(data.segments[i].segment)}
                      style={{ cursor: "pointer" }}
                      onClick={() => selectSegment(data.segments[i].segment)}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="no-data">No data available</p>}
        </div>
        <div className="chart-card">
          <h3>Spend by Segment</h3>
          {data.segments.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.segments} onClick={(e) => { if (e && e.activeLabel) selectSegment(e.activeLabel); }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="segment" />
                <YAxis />
                <Tooltip formatter={inrTooltip} />
                <Bar dataKey="spend" fill="#2563eb" radius={[8, 8, 0, 0]} style={{ cursor: "pointer" }} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="no-data">No data available</p>}
        </div>
      </div>

      {segmentFilter && (
        <div className="alert" style={{ background: "rgba(37,99,235,0.08)", border: "1px solid rgba(59,130,246,0.3)", color: "#1e40af" }}>
          Showing: <strong>{segmentFilter}</strong> customers ({displayed.length}) - <a href="/dashboard/customers" style={{ color: "#1e40af" }}>Show all</a>
        </div>
      )}

      <h3 style={{ color: "#1e293b", marginTop: "10px" }}>Customer List ({displayed.length})</h3>
      <table className="data-table">
        <thead>
          <tr><th>Name</th><th>Brand</th><th>Phone</th><th>Email</th><th>Total Spent</th><th>Visits</th><th>Segment</th><th>Action</th></tr>
        </thead>
        <tbody>
          {displayed.length === 0 ? (
            <tr><td colSpan="8" style={{ textAlign: "center", color: "#64748b", padding: "30px" }}>No customers yet. Add one with the button above.</td></tr>
          ) : (
            displayed.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td><td>{c.brand || "—"}</td><td>{c.phone}</td><td>{c.email}</td>
                <td>{formatINR(c.total_spent)}</td><td>{c.visits}</td>
                <td><span className={`tag ${tagClass(c.segment)}`}>{c.segment}</span></td>
                <td>{canDelete() ? <button className="btn btn-sm btn-danger" onClick={() => handleDelete(c.id, c.name)}>Delete</button> : <span style={{ color: "#94a3b8" }}>—</span>}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default Customer;