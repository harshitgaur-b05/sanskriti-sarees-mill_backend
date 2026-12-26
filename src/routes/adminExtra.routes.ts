import { Router } from "express";
import {
  getBlogs,
  createBlog,
  deleteBlog,
  getHeroConfig,
  updateHeroConfig
} from "../controllers/adminExtra.controller.js";
import { getHomeConfig, updateHomeConfig } from "../controllers/home.controller.js";
import { auth } from "../middleware/auth.js";

const router = Router();

// Blog routes
router.get("/blogs", getBlogs);
router.post("/blogs", createBlog);
router.delete("/blogs/:id", deleteBlog);

// Hero routes
router.get("/hero", getHeroConfig);
router.put("/hero", updateHeroConfig);

// Homepage category tiles and promo cards
router.get("/home", getHomeConfig);
router.put("/home", auth, updateHomeConfig);

export default router;
