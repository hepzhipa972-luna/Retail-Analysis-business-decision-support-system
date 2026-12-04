import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { formatINR } from "../utils/currency";
import { apiGet, apiFetch, authHeaders } from "../utils/api";
import { canEdit } from "../utils/role";
import ExportButtons from "../components/ExportButtons";

function Inventory() {
  const [items, setItems] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [newStock, setNewStock] = useState("");
  const [searchParams] = useSearchParams();
  const filter = searchParams.get("status") || "all";
  const headers = { "Content-Type": "application/json", ...authHeaders() };

  const fetchInventory = () => {
    apiGet("/api/inventory")
      .then(setItems)
      .catch(() => {});
    apiGet("/api/inventory/low-stock")
      .then(setLowStock)
      .catch(() => {});
  };

  useEffect(() => { fetchInventory(); }, []);

  const updateStock = async (id) => {
    await apiFetch(`/api/inventory/${id}/stock`, {
      method: "PUT", headers, body: JSON.stringify({ stock: parseInt(newStock) }),
    }, { retries: 1 });
    setEditingId(null);
    setNewStock("");
    fetchInventory();
  };

  const matchesFilter = (item) => {
    if (filter === "in-stock") return item.status === "In Stock";
    if (filter === "low") return item.status === "Low Stock";
    if (filter === "out") return item.status === "Out of Stock";
    return true;
  };

  const filtered = items.filter(matchesFilter);

  const filterLabel = {
    "all": "All Products",
    "in-stock": "In Stock",
    "low": "Low Stock",
    "out": "Out of Stock",
  }[filter];

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <h1 style={{ margin: 0 }}>Inventory Management</h1>
        <ExportButtons
          title="Inventory Report"
          head={["ID", "Name", "Category", "Stock", "Status", "Price"]}
          body={filtered.map((i) => [i.id, i.name, i.category, i.stock, i.status, i.selling_price])}
        />
      </div>

      {filter !== "all" && (
        <div className="alert alert-info" style={{ background: "rgba(37,99,235,0.08)", border: "1px solid rgba(59,130,246,0.3)", color: "#1e40af" }}>
          Showing: <strong>{filterLabel}</strong> ({filtered.length} items) - <a href="/dashboard/inventory" style={{ color: "#1e40af" }}>Show all</a>
        </div>
      )}

      {lowStock.length > 0 && filter === "all" && (
        <div className="alert alert-warning">
          <strong>Low Stock Alert:</strong> {lowStock.length} products need restocking
        </div>
      )}

      <table className="data-table">
        <thead>
          <tr><th>ID</th><th>Name</th><th>Category</th><th>Stock</th><th>Status</th><th>Price</th><th>Action</th></tr>
        </thead>
        <tbody>
          {filtered.map((item) => (
            <tr key={item.id} className={item.status === "Out of Stock" ? "row-danger" : item.status === "Low Stock" ? "row-warning" : ""}>
              <td>{item.id}</td><td>{item.name}</td><td>{item.category}</td>
              <td>{editingId === item.id ? (
                <div className="inline-edit">
                  <input type="number" value={newStock} onChange={(e) => setNewStock(e.target.value)} />
                  <button className="btn btn-sm btn-success" onClick={() => updateStock(item.id)}>Save</button>
                  <button className="btn btn-sm btn-secondary" onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              ) : item.stock}</td>
              <td><span className={`status-badge ${item.status === "Out of Stock" ? "badge-danger" : item.status === "Low Stock" ? "badge-warning" : "badge-success"}`}>{item.status}</span></td>
              <td>{formatINR(item.selling_price)}</td>
              <td>{canEdit() ? (editingId !== item.id && <button className="btn btn-sm btn-primary" onClick={() => { setEditingId(item.id); setNewStock(item.stock); }}>Update Stock</button>) : <span style={{ color: "#94a3b8" }}>—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Inventory;