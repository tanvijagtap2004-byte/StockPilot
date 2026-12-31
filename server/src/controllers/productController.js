import Product from "../models/Product.js";

function handleError(res, error) {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "This SKU already exists.",
    });
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
}

export async function createProduct(req, res) {
  try {
    const { name, sku, price, stock } = req.body ?? {};
    const product = await Product.create({ name, sku, price, stock });

    return res.status(201).json({ success: true, data: product });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getProducts(req, res) {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: products });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateProduct(req, res) {
  try {
    const { name, sku, price, stock } = req.body;
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { name, sku, price, stock },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({ success: true, data: product });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function deleteProduct(req, res) {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted.",
    });
  } catch (error) {
    return handleError(res, error);
  }
}