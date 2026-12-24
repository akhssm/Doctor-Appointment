import jwt from "jsonwebtoken";

/** Verify doctor JWT and ensure token is not scoped to a non-doctor role. */
const authDoctor = async (req, res, next) => {
  try {
    const dToken = req.headers.dtoken;
    if (!dToken) {
      return res.json({ success: false, message: "No token provided Login Again" });
    }

    const decoded = jwt.verify(dToken, process.env.JWT_SECRET_KEY);
    if (!decoded?.id || (decoded.role && decoded.role !== "doctor")) {
      return res.json({ success: false, message: "Invalid doctor token" });
    }

    req.docId = decoded.id;
    return next();
  } catch (error) {
    return res.json({ success: false, message: "Invalid token or error verifying token" });
  }
};

export default authDoctor;
