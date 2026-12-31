import { useEffect, useState } from "react";

function DashboardSummary({ refreshKey = 0 }) {
  const [summary, setSummary] = useState(null);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchDashboard() {
      setError("");

      try {
        const [summaryResponse, productsResponse] = await Promise.all([
          fetch("/api/dashboard/summary", { signal: controller.signal }),
          fetch("/api/products", { signal: controller.signal }),
        ]);

        const [summaryResult, productsResult] = await Promise.all([
          summaryResponse.json(),
          productsResponse.json(),
        ]);

        if (!summaryResponse.ok || !summaryResult.success) {
          throw new Error(
            summaryResult.message || "Could not load dashboard."
          );
        }

        if (!productsResponse.ok || !productsResult.success) {
          throw new Error(
            productsResult.message || "Could not load products."
          );
        }

        setSummary(summaryResult.data);
        setLowStockProducts(
          productsResult.data.filter((product) => product.stock <= 10)
        );
      } catch (error) {
        if (error.name !== "AbortError") {
          setError(error.message);
        }
      }
    }

    fetchDashboard();
    return () => controller.abort();
  }, [refreshKey]);

  if (error) return <p role="alert">Error: {error}</p>;
  if (!summary) return <p>Loading dashboard...</p>;

  const formatRupees = (value) =>
    Number(value).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
    });

  return (
    <section>
      <h2>Dashboard Summary</h2>

      <div className="dashboard-summary">
        <article className="low-stock-card">
          <h3>Low Stock</h3>
          <p>{lowStockProducts.length}</p>
          <small>Products with 10 units or fewer</small>
        </article>

        <article>
          <h3>Total Products</h3>
          <p>{summary.totalProducts}</p>
        </article>

        <article>
          <h3>Units in Stock</h3>
          <p>{summary.totalStock}</p>
        </article>

        <article>
          <h3>Purchase Value</h3>
          <p>{formatRupees(summary.totalPurchaseValue)}</p>
        </article>

        <article>
          <h3>Sales Value</h3>
          <p>{formatRupees(summary.totalSalesValue)}</p>
        </article>
      </div>

      <h2>Low-Stock Products</h2>

      {lowStockProducts.length === 0 ? (
        <p>No low-stock products.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Remaining Units</th>
            </tr>
          </thead>
          <tbody>
            {lowStockProducts.map((product) => (
              <tr key={product._id}>
                <td>{product.name}</td>
                <td>{product.sku}</td>
                <td>{product.stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default DashboardSummary;