import Product from "../models/Product.js";
import Purchase from "../models/Purchase.js";
import Sale from "../models/Sale.js";

export const getDashboardSummary = async (req, res) => {
  try {
    const [products, purchases, sales, lowStockCount] = await Promise.all([
      Product.aggregate([
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            totalStock: { $sum: "$stock" },
          },
        },
      ]),
      Purchase.aggregate([
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
      Sale.aggregate([
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
      Product.countDocuments({ stock: { $lte: 10 } }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalProducts: products[0]?.count ?? 0,
        totalStock: products[0]?.totalStock ?? 0,
        totalPurchaseValue: purchases[0]?.total ?? 0,
        totalSalesValue: sales[0]?.total ?? 0,
        lowStockCount,
      },
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load dashboard summary.",
    });
  }
};