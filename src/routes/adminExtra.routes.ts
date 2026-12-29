import { Router } from "express";
import {
  getHeroConfig,
  updateHeroConfig
} from "../controllers/adminExtra.controller.js";
import { getHomeConfig, updateHomeConfig } from "../controllers/home.controller.js";
import { auth } from "../middleware/auth.js";

const router = Router();

// Hero routes
router.get("/hero", getHeroConfig);
router.put("/hero", auth, updateHeroConfig);

// Homepage category tiles and promo cards
router.get("/home", getHomeConfig);
router.put("/home", auth, updateHomeConfig);

export default router;
