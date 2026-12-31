import mongoose from "mongoose";
import Product from "../models/Product.js";
import Purchase from "../models/Purchase.js";

export async function createPurchase(req, res) {
  const { product, supplier, quantity, unitPrice } = req.body ?? {};

  if (!mongoose.isValidObjectId(product)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid product ID.",
    });
  }

  if (typeof supplier !== "string" || !supplier.trim()) {
    return res.status(400).json({
      success: false,
      message: "Supplier is required.",
    });
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({
      success: false,
      message: "Quantity must be a whole number greater than zero.",
    });
  }

  if (
    typeof unitPrice !== "number" ||
    !Number.isFinite(unitPrice) ||
    unitPrice < 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Unit price must be a non-negative number.",
    });
  }

  try {
    const existingProduct = await Product.findById(product);

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const purchase = await Purchase.create({
      product,
      productName: existingProduct.name,
      productSku: existingProduct.sku,
      supplier: supplier.trim(),
      quantity,
      unitPrice,
      totalAmount: quantity * unitPrice,
    });

    const updatedProduct = await Product.findByIdAndUpdate(
      product,
      { $inc: { stock: quantity } },
      { new: true }
    );

    if (!updatedProduct) {
      return res.status(409).json({
        success: false,
        message:
          "Purchase saved, but the product was not found for the stock update.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Purchase saved and stock updated.",
      data: purchase,
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Create purchase error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not complete the purchase. Check the server terminal.",
    });
  }
}

export async function getPurchases(req, res) {
  try {
    const purchases = await Purchase.find()
      .populate("product", "name sku")
      .sort({ createdAt: -1 })
      .lean();

    const data = purchases.map((purchase) => ({
      ...purchase,
      productName:
        purchase.productName?.trim() ||
        purchase.product?.name ||
        "",
      productSku:
        purchase.productSku?.trim() ||
        purchase.product?.sku ||
        "",
    }));

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Get purchases error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load purchases.",
    });
  }
}