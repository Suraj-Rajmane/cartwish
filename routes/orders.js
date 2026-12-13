const express = require("express");
const authMiddleware = require("../middlewares/auth");
const Order = require("../models/orders");
const crypto = require("crypto");
const Razorpay = require("razorpay"); // It is class, so first letter is Capital
const Cart = require("../models/cart");
const axios = require("axios");
const { paypal, getAccessToken } = require("../config/paypal");
const checkRole = require("../middlewares/checkRole");
const router = express.Router();

// first currency = base currency
// Currency in which we saved price in database

// second currency = target currency
// Currency in which we want to convert

const fetchExchangeRate = async (targetCurrency) => {
  const response = await fetch(
    `https://v6.exchangerate-api.com/v6/${process.env.EXCHANGE_RATE_API_KEY}/pair/USD/${targetCurrency}`,
  );

  const data = await response.json();

  return data.conversion_rate;
};

router.post("/checkout", authMiddleware, async (req, res) => {
  const { currency = "USD", shippingAddress } = req.body;

  if (!shippingAddress) {
    return res
      .status(400)
      .json({ message: "Please provide your delivery address!" });
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.products.length === 0) {
    res.status(404).json({ message: "Cart not found!" });
  }
  const razorpayInstance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

  let amount = 0;
  if (currency === "USD") {
    amount = cart.totalCartPrice;
  } else {
    const exchange_rate = await fetchExchangeRate(currency);
    amount = (cart.totalCartPrice * exchange_rate).toFixed(2);
  }

  const order = await razorpayInstance.orders.create({
    amount: amount * 100,
    currency: currency, // for US => "USD" but Razorpay Account International payment should be active,
    receipt: `receipt_${Date.now()}`, // Useful in finding a specific order in Razorpay dashboard or in our database
  });

  res.json({
    success: true,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
  });
});

router.post("/paymentVerify", authMiddleware, async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    shippingAddress,
  } = req.body;

  if (!shippingAddress) {
    return res
      .status(400)
      .json({ message: "Please provide your delivery address!" });
  }

  const generatedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (generatedSignature !== razorpay_signature) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid payment signature!" });
  }

  const cart = await Cart.findOne({ user: req.user._id });

  const newOrder = new Order({
    user: req.user._id,
    products: cart.products,
    totalProducts: cart.totalProducts,
    totalPrice: cart.totalCartPrice,
    shippingAddress: shippingAddress,
    paymentId: razorpay_payment_id,
    paymentStatus: "paid",
    razorpayOrderId: razorpay_order_id,
  });

  await newOrder.save();
  await cart.deleteOne();

  return res.json({ success: true, message: "Payment verified successfully!" });
});

router.post("/paypal/create-order", authMiddleware, async (req, res) => {
  const { shippingAddress } = req.body;
  if (!shippingAddress) {
    return res
      .status(400)
      .json({ message: "Please provide your delivery address!" });
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.products.length === 0) {
    return res.status(404).json({ message: "Cart not found!" });
  }

  const token = await getAccessToken();
  const response = await axios.post(
    `${paypal.baseUrl}/v2/checkout/orders`,
    {
      intent: "CAPTURE",
      purchase_units: [
        {
          description: "Shopping Cart Order",
          amount: {
            currency_code: "USD",
            value: cart.totalCartPrice,
          },
        },
      ],
      application_context: {
        return_url: "http://127.0.0.1:5500/paypalTesting.html",
        cancel_url: "http://127.0.0.1:5500/paypalTesting.html/cancel",
      },
    },
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return res.json({
    approvalUrl: response.data.links.find((link) => link.rel === "approve")
      .href,
  });
});

router.post("/paypal/capture-order", authMiddleware, async (req, res) => {
  const { orderId, shippingAddress } = req.body;
  if (!shippingAddress) {
    return res
      .status(400)
      .json({ message: "Please provide your delivery address!" });
  }
  if (!orderId) {
    return res.status(400).json({ message: "Please provide order id!" });
  }

  const token = await getAccessToken();

  const response = await axios.post(
    `${paypal.baseUrl}/v2/checkout/orders/${orderId}/capture`,
    {},
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (response.data.status === "COMPLETED") {
    const cart = await Cart.findOne({ user: req.user._id });
    const newOrder = new Order({
      user: req.user._id,
      products: cart.products,
      totalProducts: cart.totalProducts,
      totalPrice: cart.totalCartPrice,
      shippingAddress: shippingAddress,
      paymentStatus: "paid",
      paymentId: response.data.id,
    });

    await newOrder.save();
    await cart.deleteOne();

    return res.json({ status: response.data.status });
  } else {
    return res.status(400).json({
      status: "NOT COMPLETE",
      message: "Payment does not captured successfully. Try again later!",
    });
  }
});

router.get("/", authMiddleware, async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .sort({
      createdAt: -1,
    })
    .select("-user -shippingAddress -paymentId");

  return res.json(orders);
});

router.patch(
  "/order-status/:orderId",
  authMiddleware,
  checkRole("admin"),
  async (req, res) => {
    const { status } = req.body;
    const updatedorder = await Order.findByIdAndUpdate(
      req.params.orderId,
      {
        orderStatus: status,
      },
      { returnDocument: "after" },
    );

    if (!updatedorder) {
      return res.status(404).json({ message: "Order not found!" });
    }

    res.json({ message: "Order status updated successfully!", updatedorder });
  },
);

module.exports = router;
