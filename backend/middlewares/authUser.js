import jwt from "jsonwebtoken";

/** Verify patient JWT and ensure token is not scoped to a non-patient role. */
const authUser = async (req, res, next) => {
  try {
    const { token } = req.headers;
    if (!token) {
      return res.json({ success: false, message: "No token provided Login Again" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    if (!decoded?.id || (decoded.role && decoded.role !== "user")) {
      return res.json({ success: false, message: "Invalid patient token" });
    }

    req.userId = decoded.id;
    return next();
  } catch (error) {
    return res.json({ success: false, message: "Invalid token or error verifying token" });
  }
};

export default authUser;
