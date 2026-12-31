import { useEffect, useState } from "react";
import "./App.css";
import PurchaseManagement from "./PurchaseManagement";
import SalesManagement from "./SalesManagement";
import DashboardSummary from "./DashboardSummary";

const API_URL = "/api/products";

const emptyForm = {
  name: "",
  sku: "",
  price: "",
  stock: "",
};

function App() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [dashboardRefresh, setDashboardRefresh] = useState(0);
  const [search, setSearch] = useState("");

  const searchTerm = search.trim().toLowerCase();

  const filteredProducts = products.filter((product) => {
    const name = String(product.name ?? "").toLowerCase();
    const sku = String(product.sku ?? "").toLowerCase();

    return name.includes(searchTerm) || sku.includes(searchTerm);
  });

  async function fetchProducts() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load products.");
      }

      setProducts(result.data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Refresh both the product list and dashboard totals.
  async function refreshProductsAndDashboard() {
    setDashboardRefresh((previous) => previous + 1);
    await fetchProducts();
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function handleEdit(product) {
    setError("");
    setMessage("");
    setEditingId(product._id);

    setForm({
      name: product.name,
      sku: product.sku,
      price: String(product.price),
      stock: String(product.stock),
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    const isEditing = editingId !== null;

    try {
      const response = await fetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: isEditing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: form.name.trim(),
            sku: form.sku.trim().toUpperCase(),
            price: Number(form.price),
            stock: Number(form.stock),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            (isEditing
              ? "Could not update product."
              : "Could not create product.")
        );
      }

      setForm(emptyForm);
      setEditingId(null);
      setMessage(
        isEditing
          ? "Product updated successfully."
          : "Product created successfully."
      );

      await refreshProductsAndDashboard();
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    setError("");
    setMessage("");
    setDeletingId(id);

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not delete product.");
      }

      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }

      setMessage("Product deleted successfully.");
      await refreshProductsAndDashboard();
    } catch (error) {
      setError(error.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: "40px auto", padding: 24 }}>
      <h1>StockPilot</h1>

      <DashboardSummary refreshKey={dashboardRefresh} />

      <h2>{editingId !== null ? "Edit Product" : "Add Product"}</h2>

      <form className="product-form" onSubmit={handleSubmit}>
        <label>
          Product name
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          SKU
          <input
            name="sku"
            value={form.sku}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Price
          <input
            type="number"
            name="price"
            min="0"
            step="0.01"
            value={form.price}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Stock
          <input
            type="number"
            name="stock"
            min="0"
            step="1"
            value={form.stock}
            onChange={handleChange}
            required
          />
        </label>

        <button type="submit" disabled={saving || deletingId !== null}>
          {saving
            ? "Saving..."
            : editingId !== null
              ? "Update Product"
              : "Add Product"}
        </button>

        {editingId !== null && (
          <button
            type="button"
            className="cancel-button"
            onClick={handleCancelEdit}
            disabled={saving || deletingId !== null}
          >
            Cancel
          </button>
        )}
      </form>

      {message && <p role="status">{message}</p>}
      {error && <p role="alert">Error: {error}</p>}

      <h2>Products</h2>

      <div style={{ marginBottom: 16 }}>
        <label htmlFor="product-search">Search Products</label>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input
            id="product-search"
            type="search"
            placeholder="Search by name or SKU"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{
              flex: 1,
              minWidth: 0,
              padding: 10,
              border: "1px solid #ccc",
              borderRadius: 6,
            }}
          />

          {search && (
            <button
              type="button"
              className="cancel-button"
              onClick={() => setSearch("")}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {loading && <p>Loading products...</p>}

      {!loading && !error && products.length === 0 && (
        <p>No products found.</p>
      )}

      {!loading && products.length > 0 && filteredProducts.length === 0 && (
        <p>No products match your search.</p>
      )}

      {!loading && filteredProducts.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((product) => (
              <tr key={product._id}>
                <td>{product.name}</td>
                <td>{product.sku}</td>
                <td>₹{product.price}</td>
                <td>{product.stock}</td>
                <td>
                  <div className="product-actions">
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => handleEdit(product)}
                      disabled={saving || deletingId !== null}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => handleDelete(product._id)}
                      disabled={saving || deletingId !== null}
                    >
                      {deletingId === product._id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <PurchaseManagement
        products={products}
        onPurchaseSaved={refreshProductsAndDashboard}
      />

      <SalesManagement
        products={products}
        onSaleSaved={refreshProductsAndDashboard}
      />
    </main>
  );
}

export default App;