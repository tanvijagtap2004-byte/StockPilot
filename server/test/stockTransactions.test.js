import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, test } from "node:test";
import mongoose from "mongoose";
import Product from "../src/models/Product.js";
import Purchase from "../src/models/Purchase.js";
import Sale from "../src/models/Sale.js";
import { createPurchase } from "../src/controllers/purchaseController.js";
import { createSale } from "../src/controllers/saleController.js";

const testUri =
  "mongodb://127.0.0.1:27017/stockpilot_transaction_tests?replicaSet=rs0";

let product;

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

before(async () => {
  await mongoose.connect(testUri, { serverSelectionTimeoutMS: 5000 });
});

beforeEach(async () => {
  product = await Product.create({
    name: "Transaction test product",
    sku: `TX-${new mongoose.Types.ObjectId().toString()}`,
    price: 10,
    stock: 5,
  });
});

afterEach(async () => {
  if (!product) return;

  await Promise.all([
    Purchase.deleteMany({ product: product._id }),
    Sale.deleteMany({ product: product._id }),
    Product.deleteOne({ _id: product._id }),
  ]);
  product = null;
});

after(async () => {
  await mongoose.disconnect();
});

test("purchase record failure rolls back the stock increase", async () => {
  const originalCreate = Purchase.create;
  Purchase.create = async () => {
    throw new Error("Injected purchase failure");
  };

  try {
    const response = createResponse();
    await createPurchase(
      {
        body: {
          product: product._id.toString(),
          supplier: "Test supplier",
          quantity: 3,
          unitPrice: 4,
        },
      },
      response
    );

    assert.equal(response.statusCode, 500);
    const updatedProduct = await Product.findById(product._id);
    assert.equal(updatedProduct.stock, 5);
    assert.equal(await Purchase.countDocuments({ product: product._id }), 0);
  } finally {
    Purchase.create = originalCreate;
  }
});

test("sale record failure rolls back the stock decrease", async () => {
  const originalCreate = Sale.create;
  Sale.create = async () => {
    throw new Error("Injected sale failure");
  };

  try {
    const response = createResponse();
    await createSale(
      {
        body: {
          product: product._id.toString(),
          customer: "Test customer",
          quantity: 3,
          unitPrice: 10,
        },
      },
      response
    );

    assert.equal(response.statusCode, 500);
    const updatedProduct = await Product.findById(product._id);
    assert.equal(updatedProduct.stock, 5);
    assert.equal(await Sale.countDocuments({ product: product._id }), 0);
  } finally {
    Sale.create = originalCreate;
  }
});

test("sale exceeding available stock changes neither stock nor records", async () => {
  const response = createResponse();
  await createSale(
    {
      body: {
        product: product._id.toString(),
        customer: "Test customer",
        quantity: 6,
        unitPrice: 10,
      },
    },
    response
  );

  assert.equal(response.statusCode, 400);
  const updatedProduct = await Product.findById(product._id);
  assert.equal(updatedProduct.stock, 5);
  assert.equal(await Sale.countDocuments({ product: product._id }), 0);
});
