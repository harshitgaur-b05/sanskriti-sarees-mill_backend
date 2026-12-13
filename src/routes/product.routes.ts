import { Router } from "express";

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

router.get("/", getProducts);
router.post("/seed", seedProducts);
router.post("/bulk-update", bulkUpdate);
router.get("/:id", getProduct);

router.post("/", createProduct);
router.put("/:id", updateProduct);
router.patch("/:id/stock", updateStock);
router.post("/:id/duplicate", duplicateProduct);
router.delete("/:id", deleteProduct);

export default router;