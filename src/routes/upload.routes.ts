import { Router } from "express";
import { handleImageUpload, createUploadSignature } from "../controllers/upload.controller.js";
import { auth } from "../middleware/auth.js";

const router = Router();

router.post("/upload", auth, handleImageUpload);
router.post("/upload/signature", auth, createUploadSignature);

export default router;
