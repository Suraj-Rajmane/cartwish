const express = require("express");
const authMiddleware = require("../middlewares/auth");
const Product = require("../models/product");
const Cart = require("../models/cart");
const router = express.Router();

router.post("/:productId", authMiddleware, async (req, res) => {
  const { quantity } = req.body;
  const productId = req.params.productId;
  const userId = req.user._id;

  // Validate inputs
  if (!productId || !quantity) {
    return res.status(400).json({ message: "Missing required fields!" });
  }

  // Check if the product exists
  const product = await Product.findById(productId);

  if (!product) {
    return res.status(404).json({ message: "Product not found!" });
  }

  if (product.stock < quantity) {
    return res.status(400).json({ message: "Stock is not enough" });
  }

  // Find the users cart
  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = new Cart({
      user: userId,
      products: [],
      totalProducts: 0,
      totalCartPrice: 0,
    });
  }

  // Check if the product is already available in the cart

  const existingProductIndex = cart.products.findIndex(
    (product) => product.productId.toString() === productId.toString(),
  );

  if (existingProductIndex !== -1) {
    if (
      cart.products[existingProductIndex].quantity + quantity >
      product.stock
    ) {
      return res.status(400).json({ message: "Stock is not enough" });
    }

    cart.products[existingProductIndex].quantity += quantity;
  } else {
    cart.products.push({
      productId: productId,
      quantity: quantity,
      title: product.title,
      price: product.price,
      image: product.images[0],
    });
  }

  cart.totalProducts = cart.products.reduce(
    (acc, currentValue) => acc + currentValue.quantity,
    0,
  );

  cart.totalCartPrice = cart.products.reduce(
    (acc, currentValue) => acc + currentValue.price * currentValue.quantity,
    0,
  );

  await cart.save();

  return res
    .status(200)
    .json({ message: "Product added to cart successfully!", cart: cart });
});

router.get("/", authMiddleware, async (req, res) => {
  const userId = req.user._id;

  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    return res.status(404).json({ message: "User cart is empty!" });
  }

  return res.json(cart);
});

router.patch("/increase/:productId", authMiddleware, async (req, res) => {
  const productId = req.params.productId;
  const userId = req.user._id;

  // Check if the product exists
  const product = await Product.findById(productId);

  if (!product) {
    return res.status(404).json({ message: "Product not found!" });
  }

  // find the current user cart
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    return res.status(404).json({ message: "Cart not found!" });
  }

  // find the product in the products array in cart

  const index = cart.products.findIndex(
    (product) => product.productId.toString() === productId.toString(),
  );

  if (index === -1) {
    return res.status(404).json({ message: "Product not found in the cart!" });
  }

  if (cart.products[index].quantity === product.stock) {
    return res.status(400).json({
      message: "Product run out of stock, can't increase product by one!",
    });
  }

  // increase the product quantity
  cart.products[index].quantity += 1;

  // update totalProducts & totalCartPrice
  cart.totalProducts += 1;
  cart.totalCartPrice += product.price;

  // save the updated cart
  await cart.save();

  return res.json({
    message: "Product quantity increased successfully!",
    cart: cart,
  });
});

// decrease the product quantity
router.patch("/decrease/:productId", authMiddleware, async (req, res) => {
  const productId = req.params.productId;
  const userId = req.user._id;

  // Check if the product exists
  const product = await Product.findById(productId);

  if (!product) {
    return res.status(404).json({ message: "Product not found!" });
  }

  // find the current user cart
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    return res.status(404).json({ message: "Cart not found!" });
  }

  // find the product in the products array in cart

  const index = cart.products.findIndex(
    (product) => product.productId.toString() === productId.toString(),
  );

  if (index === -1) {
    return res.status(404).json({ message: "Product not found in the cart!" });
  }

  // Check condition for quantity 1
  if (cart.products[index].quantity > 1) {
    // decrease the product quantity
    cart.products[index].quantity -= 1;
  } else {
    cart.products.splice(index, 1);
  }

  // update totalProducts & totalCartPrice
  cart.totalProducts -= 1;
  cart.totalCartPrice -= product.price;

  // save the updated cart
  await cart.save();

  return res.json({
    message: "Product quantity decreased successfully!",
    cart: cart,
  });
});

router.patch("/remove/:productId", authMiddleware, async (req, res) => {
  const productId = req.params.productId;
  const userId = req.user._id;

  // Check if the product exists
  const product = await Product.findById(productId);

  if (!product) {
    return res.status(404).json({ message: "Product not found!" });
  }

  // find the current user cart
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    return res.status(404).json({ message: "Cart not found!" });
  }

  // find the product in the products array in cart

  const index = cart.products.findIndex(
    (product) => product.productId.toString() === productId.toString(),
  );

  if (index === -1) {
    return res.status(404).json({ message: "Product not found in the cart!" });
  }

  if (
    cart.products.length === 1 &&
    cart.products[index].productId.toString() === productId.toString()
  ) {
    await Cart.findByIdAndDelete(cart._id);
    return res.json({ message: "Cart Removed successfully!" });
  }

  cart.totalProducts -= cart.products[index].quantity;
  cart.totalCartPrice -=
    cart.products[index].quantity * cart.products[index].price;

  cart.products.splice(index, 1);

  await cart.save();

  return res.json({ message: "Product removed successfully!", cart: cart });
});

module.exports = router;
