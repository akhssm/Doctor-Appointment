import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET_KEY = "test-jwt-secret-key";
process.env.ADMIN_EMAIL = "admin@clinic.test";
process.env.ADMIN_PASSWORD = "super-secret-password";

const {
  createRateLimiter,
  getAllowedOrigins,
  isOriginAllowed,
  securityHeaders,
} = await import("../middlewares/security.js");
const { default: authAdmin } = await import("../middlewares/authAdmin.js");
const { default: authDoctor } = await import("../middlewares/authDoctor.js");
const { default: authUser } = await import("../middlewares/authUser.js");
const { default: app } = await import("../server.js");

const createMockRes = () => {
  const headers = {};
  const res = {
    statusCode: 200,
    body: null,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

test("CORS allowlist permits local dev and deployed origins, rejects unknown origins", () => {
  const allowed = getAllowedOrigins();
  assert.equal(isOriginAllowed(undefined, allowed), true);
  assert.equal(isOriginAllowed("http://localhost:5173", allowed), true);
  assert.equal(isOriginAllowed("http://127.0.0.1:5174", allowed), true);
  assert.equal(
    isOriginAllowed("https://doctor-appointment-frontend-qbpv.onrender.com", allowed),
    true
  );
  assert.equal(isOriginAllowed("https://untrusted.example.com", allowed), false);
});

test("createRateLimiter allows requests up to limit and returns 429 afterwards", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2, message: "Blocked" });
  const req = { ip: "10.0.0.5", headers: {} };

  for (let i = 0; i < 2; i++) {
    let nextCalled = false;
    const res = createMockRes();
    limiter(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  }

  let blockedNext = false;
  const blockedRes = createMockRes();
  limiter(req, blockedRes, () => {
    blockedNext = true;
  });
  assert.equal(blockedNext, false);
  assert.equal(blockedRes.statusCode, 429);
  assert.deepEqual(blockedRes.body, { success: false, message: "Blocked" });
  assert.ok(blockedRes.getHeader("retry-after"));
});

test("securityHeaders sets standard HTTP hardening headers", () => {
  const res = createMockRes();
  let nextCalled = false;
  securityHeaders({}, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(res.getHeader("x-content-type-options"), "nosniff");
  assert.equal(res.getHeader("x-frame-options"), "DENY");
});

test("authAdmin verifies signed admin role JWT and rejects legacy or forged tokens", async () => {
  const validToken = jwt.sign(
    { role: "admin", email: process.env.ADMIN_EMAIL },
    process.env.JWT_SECRET_KEY,
    { expiresIn: "1h" }
  );

  const okRes = createMockRes();
  let okNext = false;
  await authAdmin({ headers: { atoken: validToken } }, okRes, () => {
    okNext = true;
  });
  assert.equal(okNext, true);

  // Legacy password-concatenated token should be rejected
  const legacyToken = jwt.sign(
    process.env.ADMIN_EMAIL + process.env.ADMIN_PASSWORD,
    process.env.JWT_SECRET_KEY
  );
  const badRes = createMockRes();
  let badNext = false;
  await authAdmin({ headers: { atoken: legacyToken } }, badRes, () => {
    badNext = true;
  });
  assert.equal(badNext, false);
  assert.equal(badRes.body.success, false);
});

test("authDoctor and authUser prevent cross-role token usage", async () => {
  const userToken = jwt.sign({ id: "u1", role: "user" }, process.env.JWT_SECRET_KEY);
  const docToken = jwt.sign({ id: "d1", role: "doctor" }, process.env.JWT_SECRET_KEY);

  const docRes = createMockRes();
  let docNext = false;
  await authDoctor({ headers: { dtoken: userToken } }, docRes, () => {
    docNext = true;
  });
  assert.equal(docNext, false);
  assert.equal(docRes.body.success, false);

  const userRes = createMockRes();
  let userNext = false;
  await authUser({ headers: { token: docToken } }, userRes, () => {
    userNext = true;
  });
  assert.equal(userNext, false);
  assert.equal(userRes.body.success, false);

  const validReq = { headers: { dtoken: docToken } };
  let validNext = false;
  await authDoctor(validReq, createMockRes(), () => {
    validNext = true;
  });
  assert.equal(validNext, true);
  assert.equal(validReq.docId, "d1");
});

test("Express app serves health endpoint with security headers and enforces CORS policy", async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get("x-powered-by"), null);
    assert.equal(healthRes.headers.get("x-content-type-options"), "nosniff");

    const blockedCors = await fetch(`${baseUrl}/`, {
      headers: { Origin: "https://malicious.example.com" },
    });
    assert.equal(blockedCors.status, 403);
    const corsJson = await blockedCors.json();
    assert.equal(corsJson.success, false);

    const protectedRes = await fetch(`${baseUrl}/api/admin/dashboard`);
    const protectedJson = await protectedRes.json();
    assert.equal(protectedJson.success, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
