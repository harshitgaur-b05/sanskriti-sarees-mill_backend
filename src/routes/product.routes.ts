import { Router, RequestHandler } from "express";
import { auth } from "../middleware/auth.js";

import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  seedProducts,
  updateStock,
  bulkUpdate,
  duplicateProduct
} from "../controllers/product.controller.js";

const router = Router();

// Drafts are for the admin panel only
const draftsNeedAuth: RequestHandler = (req, res, next) => (req.query.includeDrafts ? void auth(req, res, next) : next());

router.get("/", draftsNeedAuth, getProducts);
router.post("/seed", auth, seedProducts);
router.post("/bulk-update", auth, bulkUpdate);
router.get("/:id", draftsNeedAuth, getProduct);

router.post("/", auth, createProduct);
router.put("/:id", auth, updateProduct);
router.patch("/:id/stock", auth, updateStock);
router.post("/:id/duplicate", auth, duplicateProduct);
router.delete("/:id", auth, deleteProduct);

export default router;