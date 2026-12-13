const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const Joi = require("joi"); // returns a class so use Capital first letter
const jwt = require("jsonwebtoken");
const User = require("../models/users");
const authMiddleware = require("../middlewares/auth");

const createUserSchema = Joi.object({
  name: Joi.string().min(3).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  deliveryAddress: Joi.string().min(5).required(),
});

router.post("/", async (req, res) => {
  const { name, email, password, deliveryAddress } = req.body;

  const joiValidation = createUserSchema.validate(req.body);

  if (joiValidation.error) {
    return res.status(400).json(joiValidation.error.details[0].message);
  }

  const user = await User.findOne({ email: email });

  if (user) {
    return res.status(400).json({ message: "User already exists" });
  }

  const hashedPass = await bcrypt.hash(password, 10);

  const newUser = new User({
    name: name,
    email: email,
    password: hashedPass,
    deliveryAddress: deliveryAddress,
  });

  await newUser.save();

  const { accessToken, refreshToken } = generateTokens({
    _id: newUser._id,
    name: newUser.name,
    role: newUser.role,
  });

  const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
  newUser.refreshToken = hashedRefreshToken;
  await newUser.save();

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: false, // Chnage this to true for production
    sameSite: "none",
    // domain: "api.backend.com",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7days
  });

  res.status(201).json(accessToken);
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  // find user from database by email
  const user = await User.findOne({ email: email });

  if (!user) {
    return res.status(401).json({ message: "Invalid Credentials" });
  }

  // compare encrypted password
  const validPassword = await bcrypt.compare(password, user.password);

  if (!validPassword) {
    return res.status(401).json({ message: "Invalid Credentials" });
  }

  // create JSON Web Token & send it in response
  const { accessToken, refreshToken } = generateTokens({
    _id: user._id,
    name: user.name,
    role: user.role,
  });

  const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
  user.refreshToken = hashedRefreshToken;
  await user.save();

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: false, // Chnage this to true for production
    sameSite: "none",
    // domain: "api.backend.com",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7days
  });

  res.json(accessToken);
});

router.get("/", authMiddleware, async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");
  res.json(user);
});

const generateTokens = (data) => {
  const accessToken = jwt.sign(data, process.env.ACCESS_TOKEN_KEY, {
    expiresIn: "1d", // In production change this to 5m
  });

  const refreshToken = jwt.sign(
    { _id: data._id },
    process.env.REFRESH_TOKEN_KEY,
    {
      expiresIn: "7d",
    },
  );

  return { accessToken, refreshToken };
};

module.exports = router;
