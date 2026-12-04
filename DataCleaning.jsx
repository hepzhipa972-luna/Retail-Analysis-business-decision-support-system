import { useState } from "react";
import { apiFetch, authHeaders } from "../utils/api";

function DataCleaning() {
  const [rawRows, setRawRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [cleanedRows, setCleanedRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState("missing");
  const [result, setResult] = useState(null);
  const [strategy, setStrategy] = useState("fill_zero");
  const [keyColumns, setKeyColumns] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const loadSampleData = () => {
    const sample = [
      { id: 1, name: "Product A", price: "100", qty: "5", category: "Electronics" },
      { id: 2, name: "Product B", price: "", qty: "3", category: "Groceries" },
      { id: 3, name: "Product A", price: "100", qty: "5", category: "Electronics" },
      { id: 4, name: "Product C", price: "250.50", qty: "", category: "Clothing" },
      { id: 5, name: "", price: "75", qty: "2", category: "Electronics" },
      { id: 6, name: "Product D", price: "N/A", qty: "1", category: "" },
    ];
    setRawRows(sample);
    setColumns(Object.keys(sample[0]));
    setCleanedRows([]);
    setResult(null);
    setShowPreview(true);
  };

  const handleMissing = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/data/clean/missing", {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ rows: rawRows, columns, strategy }),
      }, { retries: 1 });
      setCleanedRows(res.cleanedRows);
      setResult({ type: "missing", ...res });
    } catch (e) {
      setResult({ type: "error", message: "Failed" });
    }
    setLoading(false);
  };

  const handleDeduplicate = async () => {
    setLoading(true);
    try {
      const kCols = keyColumns.split(",").map((c) => c.trim()).filter(Boolean);
      const res = await apiFetch("/api/data/clean/deduplicate", {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ rows: rawRows, columns, keyColumns: kCols.length ? kCols : columns }),
      }, { retries: 1 });
      setCleanedRows(res.dedupedRows);
      setResult({ type: "deduplicate", ...res });
    } catch (e) {
      setResult({ type: "error", message: "Failed" });
    }
    setLoading(false);
  };

  const handleStandardize = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/data/clean/standardize", {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ rows: rawRows, columns }),
      }, { retries: 1 });
      setCleanedRows(res.standardizedRows);
      setResult({ type: "standardize", ...res });
    } catch (e) {
      setResult({ type: "error", message: "Failed" });
    }
    setLoading(false);
  };

  const currentRows = cleanedRows.length > 0 ? cleanedRows : rawRows;

  return (
    <div className="page">
      <h1>Data Cleaning</h1>
      <p className="page-desc">Handle missing values, remove duplicates, standardize formats</p>

      <div className="kpi-grid" style={{ marginBottom: "20px" }}>
        <div className="kpi-card"><h4>Original Rows</h4><p className="kpi-value">{rawRows.length}</p></div>
        <div className="kpi-card"><h4>Columns</h4><p className="kpi-value">{columns.length}</p></div>
        <div className="kpi-card"><h4>Cleaned Rows</h4><p className="kpi-value">{currentRows.length}</p></div>
      </div>

      {showPreview && (
        <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
          <button className="btn btn-primary" onClick={loadSampleData}>Load Sample Data</button>
        </div>
      )}

      {rawRows.length > 0 && (
        <>
          <div className="tabs">
            <button className={activeSection === "missing" ? "active" : ""} onClick={() => setActiveSection("missing")}>Missing Values</button>
            <button className={activeSection === "deduplicate" ? "active" : ""} onClick={() => setActiveSection("deduplicate")}>Remove Duplicates</button>
            <button className={activeSection === "standardize" ? "active" : ""} onClick={() => setActiveSection("standardize")}>Standardize</button>
          </div>

          {activeSection === "missing" && (
            <div>
              <h3>Handle Missing Values</h3>
              <div style={{ marginBottom: "16px" }}>
                <label>Strategy: </label>
                <select value={strategy} onChange={(e) => setStrategy(e.target.value)} className="form-input" style={{ width: "200px" }}>
                  <option value="fill_zero">Fill with 0</option>
                  <option value="fill_empty">Fill with N/A</option>
                  <option value="fill_mean">Fill with Mean</option>
                  <option value="fill_median">Fill with Median</option>
                  <option value="drop">Drop rows</option>
                </select>
              </div>
              <button className="btn btn-primary" onClick={handleMissing} disabled={loading}>
                {loading ? "Processing..." : "🧹 Clean Missing Values"}
              </button>
            </div>
          )}

          {activeSection === "deduplicate" && (
            <div>
              <h3>Remove Duplicate Records</h3>
              <div style={{ marginBottom: "16px" }}>
                <label>Key columns (comma separated): </label>
                <input
                  type="text"
                  className="form-input"
                  value={keyColumns}
                  onChange={(e) => setKeyColumns(e.target.value)}
                  placeholder="name, price"
                  style={{ width: "300px" }}
                />
              </div>
              <button className="btn btn-primary" onClick={handleDeduplicate} disabled={loading}>
                {loading ? "Processing..." : "🗑️ Remove Duplicates"}
              </button>
            </div>
          )}

          {activeSection === "standardize" && (
            <div>
              <h3>Standardize Formats</h3>
              <p style={{ color: "#64748b", marginBottom: "12px" }}>Converts dates to YYYY-MM-DD, removes currency symbols, converts numbers</p>
              <button className="btn btn-primary" onClick={handleStandardize} disabled={loading}>
                {loading ? "Processing..." : "🔧 Standardize Formats"}
              </button>
            </div>
          )}

          {result && (
            <div className="alert alert-success" style={{ marginTop: "16px" }}>
              <p>{result.message || "Done!"}</p>
              {result.missingCounts && <p>Missing values found: {JSON.stringify(result.missingCounts)}</p>}
              {result.duplicatesRemoved !== undefined && <p>Duplicates removed: {result.duplicatesRemoved}</p>}
              {result.transformations && <p>Transformations: {result.transformations.join(", ")}</p>}
            </div>
          )}
        </>
      )}

      {currentRows.length > 0 && (
        <div style={{ marginTop: "24px" }}>
          <h3>Data Preview ({currentRows.length} rows)</h3>
          <div style={{ overflowX: "auto", maxHeight: "400px", overflowY: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>{columns.map((c, i) => <th key={i}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {currentRows.slice(0, 50).map((row, i) => (
                  <tr key={i}>{columns.map((c, j) => <td key={j}>{row[c] !== undefined && row[c] !== null ? String(row[c]) : ""}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataCleaning;
