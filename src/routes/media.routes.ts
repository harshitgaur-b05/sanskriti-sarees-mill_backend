import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import cloudinary from "../lib/cloudinary.js";
import { auth } from "../middleware/auth.js";

// Vercel rejects request bodies over 4.5 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, done) => done(null, /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)),
});

const router = Router();

// Images already in the Cloudinary account, newest first, for the image picker
router.get("/images", auth, async (req: Request, res: Response) => {
  try {
    const next = typeof req.query.next === "string" ? req.query.next : undefined;
    const result = await cloudinary.api.resources({ resource_type: "image", type: "upload", max_results: 48, direction: "desc", next_cursor: next });
    return res.json({
      cloudName: cloudinary.config().cloud_name,
      next: result.next_cursor ?? null,
      images: result.resources.map((r: any) => ({ url: r.secure_url, publicId: r.public_id, width: r.width, height: r.height })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not load your uploaded images" });
  }
});

router.post("/upload", auth, upload.single("image"), async (req: Request, res: Response) => {
  if (!req.file) return res.status(400).json({ message: "Choose a JPEG, PNG, WebP or GIF image" });
  try {
    const source = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
    const r = await cloudinary.uploader.upload(source, { folder: "sanskriti_blogs", resource_type: "image" });
    return res.json({ url: r.secure_url, publicId: r.public_id, width: r.width, height: r.height });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Upload failed. Please try again." });
  }
});

router.use((error: any, _req: Request, res: Response, next: NextFunction) => {
  if (error instanceof multer.MulterError) return res.status(400).json({ message: "Images must be 4 MB or smaller" });
  return next(error);
});

export default router;
