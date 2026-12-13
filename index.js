// Global configs
require("dotenv").config();
require("./config/passport");
require("winston-mongodb");

// Third-party modules
const express = require("express");
const mongoose = require("mongoose");
const winston = require("winston");
const cookieParser = require("cookie-parser");
const cors = require("cors");

// Routes Modules
const userRoutes = require("./routes/users");
const authRoutes = require("./routes/auth");
const categoryRoutes = require("./routes/category");
const productRoutes = require("./routes/product");
const cartRoutes = require("./routes/cart");
const orderRoutes = require("./routes/orders");

// Initialize Express App
const app = express();

// Constants
const PORT = process.env.PORT || 3000;

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json(),
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({
      filename: "logs/errors.log",
      level: "error",
    }),
    new winston.transports.MongoDB({
      db: "mongodb://localhost:27017/cartwish",
      level: "error",
    }),
  ],
});

// Catch unhandled synchronous errors that weren't caught in try-catch blocks
process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception", err);
  logger.on("finish", () => {
    process.exit(1);
  });
  logger.end();
});

// Catch unhandled promise rejection
process.on("unhandledRejection", (err) => {
  logger.error("Unhandled Promise Rejection", err);
  logger.on("finish", () => {
    process.exit(1);
  });
  logger.end();
});

// throw new Error("Something failed in Node Application!");

// const rejectedPromise = new Promise((resolve, reject) => {
//   reject(new Error("Error in the Promise!"));
// });

// rejectedPromise.then(() => console.log("Promise is working"));

// Database connection
mongoose
  .connect("mongodb://localhost:27017/cartwish")
  .then(() => logger.info("MongoDB connected successfully!!"))
  .catch((err) => {
    logger.error("MongoDB failed to connect!!", err);
    logger.on("finish", () => {
      process.exit(1);
    });
    logger.end();
  });

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Serve static files
app.use("/uploads/category", express.static("uploads/category"));
app.use("/uploads/products", express.static("uploads/products"));

// API Routes
app.use("/api/user", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/order", orderRoutes);

// Custom Error Handler
app.use((error, req, res, next) => {
  console.log("Error Middleware is running");
  // log the error in file or in database
  logger.error(error.message, {
    method: req.method,
    path: req.originalUrl,
    stack: error.stack,
  });
  return res.status(500).json({ message: "Internal Server Error!" });
});

// Start the server
app.listen(PORT, () => logger.info(`Server is listening on port ${PORT}...`));
