import jwt from "jsonwebtoken";

/** Verify admin JWT signature, role claim, and configured admin email. */
const authAdmin = async (req, res, next) => {
  try {
    const { atoken } = req.headers;
    if (!atoken) {
      return res.json({ success: false, message: "No token provided Login Again" });
    }

    const decoded = jwt.verify(atoken, process.env.JWT_SECRET_KEY);

    if (
      !decoded ||
      typeof decoded !== "object" ||
      decoded.role !== "admin" ||
      decoded.email !== process.env.ADMIN_EMAIL
    ) {
      return res.json({ success: false, message: "Invalid or expired admin token" });
    }

    req.adminEmail = decoded.email;
    return next();
  } catch (error) {
    return res.json({ success: false, message: "Invalid token or error verifying token" });
  }
};

export default authAdmin;
