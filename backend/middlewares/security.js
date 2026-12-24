const DEFAULT_PROD_ORIGINS = [
  "https://doctor-appointment-frontend-qbpv.onrender.com",
  "https://doctor-appointment-admin-imam.onrender.com",
];

/** Build normalized CORS allowlist from defaults and environment variables. */
export const getAllowedOrigins = () => {
  const extra = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return new Set(
    [
      ...DEFAULT_PROD_ORIGINS,
      process.env.FRONTEND_URL,
      process.env.ADMIN_URL,
      ...extra,
    ]
      .filter(Boolean)
      .map((url) => url.replace(/\/+$/, ""))
  );
};

/** Validate whether a request origin is permitted by the CORS allowlist or local dev. */
export const isOriginAllowed = (origin, allowedOrigins = getAllowedOrigins()) => {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, "");
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
    return true;
  }
  return allowedOrigins.has(normalized);
};

/** Express CORS options enforcing allowlist while supporting credentials & dev ports. */
export const buildCorsOptions = () => {
  const allowedOrigins = getAllowedOrigins();
  return {
    origin(origin, callback) {
      if (isOriginAllowed(origin, allowedOrigins)) {
        return callback(null, true);
      }
      const err = new Error("Origin not allowed by CORS policy");
      err.status = 403;
      return callback(err);
    },
  };
};

/** Attach standard HTTP hardening response headers. */
export const securityHeaders = (req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
};

/**
 * Create a lightweight sliding-window in-memory rate limiter middleware.
 * Protects auth endpoints from brute-force attempts without external Redis setup.
 */
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 30,
  message = "Too many requests. Please try again later.",
  skip = () => false,
} = {}) => {
  const hits = new Map();

  const cleanupExpired = (now) => {
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  };

  return (req, res, next) => {
    if (skip(req)) return next();

    const now = Date.now();
    if (hits.size > 5000) {
      cleanupExpired(now);
    }

    const clientIp =
      req.ip ||
      req.headers["x-forwarded-for"]?.toString().split(",")[0]?.trim() ||
      req.socket?.remoteAddress ||
      "unknown";

    let entry = hits.get(clientIp);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(clientIp, entry);
    }

    entry.count += 1;

    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, max - entry.count)));

    if (entry.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({ success: false, message });
    }

    return next();
  };
};

/** Global JSON error handler preventing raw stack leaks on CORS / Multer / JSON failures. */
export const apiErrorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err?.status || (err?.name === "MulterError" ? 400 : 500);
  const message =
    err?.code === "LIMIT_FILE_SIZE"
      ? "Uploaded image must be 5 MB or smaller."
      : err?.message || "Unexpected server error";
  return res.status(status).json({ success: false, message });
};
