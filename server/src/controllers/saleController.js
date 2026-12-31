import mongoose from "mongoose";
import Product from "../models/Product.js";
import Sale from "../models/Sale.js";

// Create a sale and reduce stock
export const createSale = async (req, res) => {
  try {
    const { product, customer, quantity, unitPrice } = req.body ?? {};

    if (!mongoose.isValidObjectId(product)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (typeof customer !== "string" || !customer.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer name is required.",
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number.",
      });
    }

    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Unit price must be zero or greater.",
      });
    }

    const session = await mongoose.startSession();
    let sale;

    try {
      await session.withTransaction(async () => {
        const updatedProduct = await Product.findOneAndUpdate(
          { _id: product, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { returnDocument: "after", session }
        );

        if (!updatedProduct) {
          const error = new Error(
            "Product unavailable or insufficient stock."
          );
          error.code = "INSUFFICIENT_STOCK";
          throw error;
        }

        [sale] = await Sale.create(
          [{
            product,
            productName: updatedProduct.name,
            productSku: updatedProduct.sku,
            customer: customer.trim(),
            quantity,
            unitPrice,
            totalAmount: quantity * unitPrice,
          }],
          { session }
        );
      });
    } finally {
      await session.endSession();
    }

    return res.status(201).json({
      success: true,
      message: "Sale created successfully.",
      data: sale,
    });
  } catch (error) {
    if (error.code === "INSUFFICIENT_STOCK") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Create sale error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not complete the sale. Check the server terminal.",
    });
  }
};

// Get all sales with product details
export const getSales = async (req, res) => {
  try {
    const sales = await Sale.find()
      .populate("product", "name sku")
      .sort({ createdAt: -1 })
      .lean();

    const data = sales.map((sale) => ({
      ...sale,
      productName:
        sale.productName?.trim() ||
        sale.product?.name ||
        "",
      productSku:
        sale.productSku?.trim() ||
        sale.product?.sku ||
        "",
    }));

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Get sales error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load sales.",
    });
  }
};