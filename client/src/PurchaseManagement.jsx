import { useEffect, useState } from "react";

const PURCHASE_API = "/api/purchases";

const emptyPurchase = {
  product: "",
  supplier: "",
  quantity: "",
  unitPrice: "",
};

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function PurchaseManagement({ products = [], onPurchaseSaved }) {
  const [form, setForm] = useState(emptyPurchase);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const searchTerm = search.trim().toLowerCase();

  const filteredPurchases = purchases.filter((purchase) => {
    const productName = String(
      purchase.productName || purchase.product?.name || ""
    ).toLowerCase();

    const productSku = String(
      purchase.productSku || purchase.product?.sku || ""
    ).toLowerCase();

    const supplier = String(purchase.supplier ?? "").toLowerCase();

    return (
      productName.includes(searchTerm) ||
      productSku.includes(searchTerm) ||
      supplier.includes(searchTerm)
    );
  });

  async function fetchPurchases() {
    setLoading(true);

    try {
      const response = await fetch(PURCHASE_API);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load purchases.");
      }

      setPurchases(Array.isArray(result.data) ? result.data : []);
    } catch (error) {
      setError(error.message || "Could not load purchases.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPurchases();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.product || !form.supplier.trim()) {
      setError("Select a product and enter a supplier.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(PURCHASE_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: form.product,
          supplier: form.supplier.trim(),
          quantity: Number(form.quantity),
          unitPrice: Number(form.unitPrice),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not save purchase.");
      }

      setForm(emptyPurchase);
      setMessage(result.message || "Purchase saved.");
      await fetchPurchases();

      if (typeof onPurchaseSaved === "function") {
        await onPurchaseSaved();
      }
    } catch (error) {
      setError(error.message || "Could not complete the request.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <h2>Record Purchase</h2>

      <form className="product-form" onSubmit={handleSubmit}>
        <label>
          Product
          <select
            name="product"
            value={form.product}
            onChange={handleChange}
            required
          >
            <option value="">Select a product</option>
            {products.map((product) => (
              <option key={product._id} value={product._id}>
                {product.name} ({product.sku})
              </option>
            ))}
          </select>
        </label>

        <label>
          Supplier
          <input
            name="supplier"
            value={form.supplier}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Quantity
          <input
            type="number"
            name="quantity"
            min="1"
            step="1"
            value={form.quantity}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Unit price
          <input
            type="number"
            name="unitPrice"
            min="0"
            step="0.01"
            value={form.unitPrice}
            onChange={handleChange}
            required
          />
        </label>

        <p>
          Total: ₹
          {(Number(form.quantity) * Number(form.unitPrice)).toFixed(2)}
        </p>

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Purchase"}
        </button>
      </form>

      {message && <p role="status">{message}</p>}
      {error && <p role="alert">Error: {error}</p>}

      <h2>Purchase History</h2>

      <div style={{ marginBottom: 16 }}>
        <label htmlFor="purchase-search">Search Purchases</label>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input
            id="purchase-search"
            type="search"
            placeholder="Search by product, SKU or supplier"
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

      {loading && <p>Loading purchases...</p>}

      {!loading && purchases.length === 0 && !error && (
        <p>No purchases found.</p>
      )}

      {!loading &&
        purchases.length > 0 &&
        filteredPurchases.length === 0 && (
          <p>No purchases match your search.</p>
        )}

      {!loading && filteredPurchases.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Supplier</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total</th>
                <th>Date &amp; Time</th>
              </tr>
            </thead>

            <tbody>
              {filteredPurchases.map((purchase) => (
                <tr key={purchase._id}>
                  <td>
                    <div>
                      {purchase.productName ||
                        purchase.product?.name ||
                        "Product details missing"}
                    </div>
                    <small>
                      {purchase.productSku || purchase.product?.sku || "—"}
                    </small>
                  </td>
                  <td>{purchase.supplier}</td>
                  <td>{purchase.quantity}</td>
                  <td>₹{Number(purchase.unitPrice).toFixed(2)}</td>
                  <td>₹{Number(purchase.totalAmount).toFixed(2)}</td>
                  <td>{formatDateTime(purchase.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default PurchaseManagement;