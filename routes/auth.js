const express = require("express");
const router = express.Router();
const passport = require("passport");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const User = require("../models/users");

router.get(
  "/google",
  passport.authenticate("google", { scope: ["email", "profile"] }),
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "http://localhost:5173/login",
  }),
  async (req, res) => {
    const profile = req.user;
    const { accessToken, refreshToken } = handleOAuth(profile, "googleId");

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: false, // Chnage this to true for production
      sameSite: "none",
      // domain: "api.backend.com",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7days
    });

    res.redirect(`http://localhost:5173/dashboard?token=${accessToken}`);
  },
);

router.get(
  "/facebook",
  passport.authenticate("facebook", { scope: ["public_profile", "email"] }),
);

router.get(
  "/facebook/callback",
  passport.authenticate("facebook", {
    session: false,
    failureRedirect: "http://localhost:5173/login",
  }),
  async (req, res) => {
    const profile = req.user;
    const { accessToken, refreshToken } = handleOAuth(profile, "facebookId");

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: false, // Chnage this to true for production
      sameSite: "none",
      // domain: "api.backend.com",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7days
    });

    res.redirect(`http://localhost:5173/dashboard?token=${accessToken}`);
  },
);

const handleOAuth = async (profile, providerId) => {
  // Check if user is available or not using googleId or email
  let user = await User.findOne({
    $or: [{ [providerId]: profile.id }, { email: profile.emails[0].value }],
  });

  if (user) {
    // User is available - update googleId, generate the JWT token and send it in response
    if (!user[providerId]) {
      user[providerId] = profile.id;
      await user.save();
    }
  } else {
    // User is not available - create a new user, generate the JWT token and send it in response
    user = new User({
      name: profile.displayName,
      email: profile.emails[0].value,
      [providerId]: profile.id,
    });
    await user.save();
  }

  const { accessToken, refreshToken } = generateTokens({
    _id: user._id,
    name: user.name,
    role: user.role,
  });

  const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
  user.refreshToken = hashedRefreshToken;
  await user.save();

  return { accessToken, refreshToken };
};

router.post("/refresh", async (req, res) => {
  const userRefreshToken = req.cookies.refreshToken;
  console.log(userRefreshToken);

  if (!userRefreshToken) {
    return res.status(401).json({ message: "No refresh token provided!" });
  }
  let decodedUser;
  try {
    decodedUser = jwt.verify(userRefreshToken, process.env.REFRESH_TOKEN_KEY);
  } catch (error) {
    return res.status(403).json({ message: "Invalid Refresh Token!" });
  }

  const user = await User.findById(decodedUser._id);

  if (!user) {
    return res.status(404).json({ message: "User not found!" });
  }

  const isValid = await bcrypt.compare(userRefreshToken, user.refreshToken);

  if (!isValid) {
    return res.status(403).json({ message: "Invalid Refresh Token!" });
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

router.post("/logout", async (req, res) => {
  const userRefreshToken = req.cookies.refreshToken;
  console.log(userRefreshToken);

  if (!userRefreshToken) {
    return res.status(401).json({ message: "No refresh token provided!" });
  }
  let decodedUser;
  try {
    decodedUser = jwt.verify(userRefreshToken, process.env.REFRESH_TOKEN_KEY);
  } catch (error) {
    return res.status(403).json({ message: "Invalid Refresh Token!" });
  }

  const user = await User.findById(decodedUser._id);

  if (!user) {
    return res.status(404).json({ message: "User not found!" });
  }

  user.refreshToken = null;
  await user.save();

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: false, // Chnage this to true for production
    sameSite: "none",
    // domain: "api.backend.com",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7days
  });

  res.json({ message: "User logged out successfully!" });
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
