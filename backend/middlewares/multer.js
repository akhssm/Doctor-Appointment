import multer from "multer";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const storage = multer.diskStorage({
  filename(req, file, callback) {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    callback(null, `${Date.now()}-${safeName}`);
  },
});

const fileFilter = (req, file, callback) => {
  if (ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
    return callback(null, true);
  }
  const err = new Error("Only JPEG, PNG, WEBP, GIF, or SVG image uploads are allowed.");
  err.status = 400;
  return callback(err);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export default upload;
