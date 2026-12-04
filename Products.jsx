import { useState, useEffect } from "react";
import { formatINR } from "../utils/currency";
import { apiGet } from "../utils/api";
import ExportButtons from "../components/ExportButtons";

const CATEGORIES = ["All", "Beauty", "Groceries", "Clothing", "Electronics"];

const GROCERY_KEYWORDS = ["rice", "dal", "spice", "flour", "salt", "sugar", "millet", "nut", "dry fruit", "grocery", "grain", "masala", "pepper", "cumin", "turmeric"];

function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");

  const fetchProducts = () => {
    apiGet("/api/products")
      .then(setProducts)
      .catch(() => {});
  };

  useEffect(() => { fetchProducts(); }, []);

  // "Groceries" must match itself: the plain keyword list contains "grocery",
  // which is NOT a substring of "groceries" (cer-i vs cer-y). Always treat any
  // category containing "grocer" as a grocery category.
  const isGrocery = (cat) => {
    const c = (cat || "").toLowerCase();
    return c.includes("grocer") || GROCERY_KEYWORDS.some((k) => c.includes(k));
  };

  const filtered = products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase()) || (p.brand || "").toLowerCase().includes(search.toLowerCase());
    let matchCat;
    if (catFilter === "All") matchCat = true;
    else if (catFilter === "Groceries") matchCat = isGrocery(p.category);
    else matchCat = p.category.toLowerCase() === catFilter.toLowerCase();
    return matchSearch && matchCat;
  });

  const catCount = (cat) => {
    if (cat === "All") return products.length;
    if (cat === "Groceries") return products.filter((p) => isGrocery(p.category)).length;
    return products.filter((p) => p.category.toLowerCase() === cat.toLowerCase()).length;
  };

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <h1 style={{ margin: 0 }}>Product Management</h1>
        <ExportButtons
          title="Product Report"
          head={["ID", "Name", "Brand", "Category", "Purchase Price", "Selling Price"]}
          body={filtered.map((p) => [p.id, p.name, p.brand || "", p.category, p.purchase_price, p.selling_price])}
        />
      </div>

      <div className="category-filter-bar">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`category-filter-btn ${catFilter === cat ? "active" : ""}`}
            onClick={() => setCatFilter(cat)}
          >
            {cat}
            <span className="category-count">{catCount(cat)}</span>
          </button>
        ))}
      </div>

      <div className="search-bar">
        <input placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <p style={{ color: "#64748b", margin: "12px 0 4px" }}>Showing {filtered.length} of {products.length} products {catFilter !== "All" && `in ${catFilter}`}</p>

      <table className="data-table">
        <thead>
          <tr><th>ID</th><th>Name</th><th>Brand</th><th>Category</th><th>Purchase Price</th><th>Selling Price</th></tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr><td colSpan="6" style={{ textAlign: "center", color: "#64748b", padding: "30px" }}>No products found in this category</td></tr>
          ) : (
            filtered.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td><td>{p.name}</td><td>{p.brand || "—"}</td><td><span className="category-tag">{p.category}</span></td><td>{formatINR(p.purchase_price)}</td><td>{formatINR(p.selling_price)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default Products;
