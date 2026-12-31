import { useEffect, useState } from "react";

const SALES_API = "/api/sales";

const emptyForm = {
  product: "",
  customer: "",
  quantity: "",
  unitPrice: "",
};

function SalesManagement({ products = [], onSaleSaved }) {
  const [sales, setSales] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function fetchSales() {
    try {
      const response = await fetch(SALES_API);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load sales.");
      }

      setSales(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(err.message || "Failed to load sales.");
    }
  }

  useEffect(() => {
    fetchSales();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;

    if (name === "product") {
      const selected = products.find((item) => item._id === value);

      setForm((previous) => ({
        ...previous,
        product: value,
        unitPrice: selected ? String(selected.price) : "",
      }));
      return;
    }

    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    const selected = products.find((item) => item._id === form.product);
    const quantity = Number(form.quantity);
    const unitPrice = Number(form.unitPrice);

    if (!selected || !form.customer.trim()) {
      setError("Select a product and enter the customer name.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError("Enter a whole-number quantity greater than zero.");
      return;
    }

    if (quantity > Number(selected.stock)) {
      setError(`Only ${selected.stock} units are available in stock.`);
      return;
    }

    if (!form.unitPrice || !Number.isFinite(unitPrice) || unitPrice <= 0) {
      setError("Enter a valid unit price.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(SALES_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: form.product,
          customer: form.customer.trim(),
          quantity,
          unitPrice,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to save sale.");
      }

      setForm(emptyForm);
      setMessage("Sale saved successfully.");
      await fetchSales();

      if (typeof onSaleSaved === "function") {
        await onSaleSaved();
      }
    } catch (err) {
      setError(err.message || "Could not complete the request.");
    } finally {
      setSaving(false);
    }
  }

  const filteredSales = sales.filter((sale) => {
    const term = search.trim().toLowerCase();

    return [
      sale.productName || sale.product?.name,
      sale.productSku || sale.product?.sku,
      sale.customer,
    ].some((value) => String(value || "").toLowerCase().includes(term));
  });

  return (
    <section>
      <h2>Record Sale</h2>

      {error && <p role="alert" style={{ color: "red" }}>{error}</p>}
      {message && <p role="status" style={{ color: "green" }}>{message}</p>}

      <form onSubmit={handleSubmit} className="product-form">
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
                {product.name} ({product.sku}) — Stock: {product.stock}
              </option>
            ))}
          </select>
        </label>

        <label>
          Customer
          <input
            name="customer"
            value={form.customer}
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
            min="0.01"
            step="0.01"
            value={form.unitPrice}
            onChange={handleChange}
            required
          />
        </label>

        <p>
          Total: ₹{(
            Number(form.quantity || 0) * Number(form.unitPrice || 0)
          ).toFixed(2)}
        </p>

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Sale"}
        </button>
      </form>

      <h2>Sales History</h2>

      <label htmlFor="search-sales">Search Sales</label>
      <input
        id="search-sales"
        type="text"
        placeholder="Search by product or customer"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Customer</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Total</th>
              <th>Date &amp; Time</th>
            </tr>
          </thead>

          <tbody>
            {filteredSales.length === 0 ? (
              <tr>
                <td colSpan={6}>No sales found.</td>
              </tr>
            ) : (
              filteredSales.map((sale) => (
                <tr key={sale._id}>
                  <td>
                    <div>
                      {sale.productName ||
                        sale.product?.name ||
                        "Product details missing"}
                    </div>
                    <small>
                      {sale.productSku || sale.product?.sku || "—"}
                    </small>
                  </td>
                  <td>{sale.customer}</td>
                  <td>{sale.quantity}</td>
                  <td>₹{Number(sale.unitPrice).toFixed(2)}</td>
                  <td>₹{Number(sale.totalAmount).toFixed(2)}</td>
                  <td>
                    {new Date(sale.createdAt).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default SalesManagement;