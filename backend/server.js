import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/mongodb.js";
import connectCloudinary from "./config/cloudinary.js";
import adminRouter from "./routes/adminRoute.js";
import doctorRouter from "./routes/doctorRoute.js";
import userRouter from "./routes/userRoute.js";
import { stripeWebhook } from "./controllers/userController.js";
import {
  apiErrorHandler,
  buildCorsOptions,
  createRateLimiter,
  securityHeaders,
} from "./middlewares/security.js";

const app = express();
const Port = process.env.PORT || 4000;

app.disable("x-powered-by");
app.use(securityHeaders);
app.use(cors(buildCorsOptions()));

// Stripe requires the raw request body before JSON parsing to verify signatures
app.post(
  "/api/webhook/stripe",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

app.use(express.json({ limit: "1mb" }));

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: "Too many authentication attempts. Please try again in 15 minutes.",
  skip: () => process.env.NODE_ENV === "test",
});

const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 300,
  message: "Rate limit exceeded. Please slow down and try again shortly.",
  skip: () => process.env.NODE_ENV === "test",
});

app.use("/api/user/login", authLimiter);
app.use("/api/user/register", authLimiter);
app.use("/api/doctor/login", authLimiter);
app.use("/api/admin/login", authLimiter);
app.use("/api", apiLimiter);

// Health Check Route
app.get("/", (req, res) => {
  res.send("Backend is running successfully 🚀");
});

// Routes
app.use("/api/admin", adminRouter);
app.use("/api/doctor", doctorRouter);
app.use("/api/user", userRouter);

app.use(apiErrorHandler);

if (process.env.NODE_ENV !== "test") {
  connectDB();
  connectCloudinary();
  app.listen(Port, () => {
    console.log(`Server running on port ${Port}`);
  });
}

export default app;
