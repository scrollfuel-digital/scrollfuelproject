import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import passport from "passport";

import "./database/conn.js";
import "./config/passport.js";

import authRoutes from "./routes/authRoutes.js";
import adminUsersRoutes from "./routes/adminUsersRoutes.js";
import adminRouter from "./routes/admin.router.js";
import generalRouter from "./routes/general.router.js";
import blogRouter from "./routes/blogRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import { sanitizeRequest } from "./middleware/sanitize.js";
import { AUTH_COOKIE_NAME } from "./utils/authTokens.js";
import { ensureInitialAdmin } from "./scripts/seedAdmin.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.set("trust proxy", 1);

// Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// Render Health Check / Uptime Monitoring
app.get("/health", (_req, res) => {
  res.set("Cache-Control", "no-store");

  return res.status(200).json({
    success: true,
    service: "ScrollFuel Backend",
    status: "running",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Body & Cookie Parsers
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());

// NoSQL Injection & Input Sanitization
app.use(sanitizeRequest);

// Trusted CORS Origins
const normalizeOrigin = (url) => (url ? url.replace(/\/+$/, "") : "");

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "https://scrollfuel.in",
  "https://www.scrollfuel.in",
  "https://scrollfuelproject-git-main-divyani-bhusaris-projects-d2314264.vercel.app",
  normalizeOrigin(process.env.FRONTEND_URL),
  normalizeOrigin(process.env.CLIENT_URL),
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Origin / CSRF protection for cookie-authenticated state-changing requests
app.use((req, res, next) => {
  const mutatingMethods = ["POST", "PUT", "PATCH", "DELETE"];
  if (mutatingMethods.includes(req.method) && req.cookies?.[AUTH_COOKIE_NAME]) {
    const origin = normalizeOrigin(req.headers.origin);
    if (origin && !allowedOrigins.includes(origin)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: untrusted request origin.",
      });
    }
  }
  next();
});

app.use(passport.initialize());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRouter);
app.use("/api/admin", adminUsersRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/general", generalRouter);
app.use("/api/blog", blogRouter);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/jobs", jobRoutes);

app.get("/", (_req, res) => {
  res.send("API is running...");
});

// Error handler (never leak stack traces or secrets)
app.use((err, _req, res, _next) => {
  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "CORS policy blocked this request.",
    });
  }
  console.error("Server Error:", err?.message || err);
  return res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
});

app.listen(port, async () => {
  console.log(`Server running on http://127.0.0.1:${port}`);
  try {
    await ensureInitialAdmin();
  } catch (err) {
    console.warn("[Admin Seed] Startup seed skipped:", err.message);
  }
});
