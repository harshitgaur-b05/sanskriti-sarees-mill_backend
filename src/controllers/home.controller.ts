import { Request, Response } from "express";
import { HomeConfig } from "../models/HomeConfig.js";

/** Empty lists mean "not set yet"; the storefront then shows its built-in sections. */
export async function getHomeConfig(_req: Request, res: Response) {
  try {
    const home = await HomeConfig.findOne().lean<{ categories?: unknown[]; promos?: unknown[] }>();
    return res.json({ categories: home?.categories ?? [], promos: home?.promos ?? [] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to fetch homepage sections" });
  }
}

export async function updateHomeConfig(req: Request, res: Response) {
  const { categories, promos } = req.body ?? {};
  if (!Array.isArray(categories) || !Array.isArray(promos)) {
    return res.status(400).json({ message: "categories and promos must be lists" });
  }
  try {
    const home = await HomeConfig.findOneAndUpdate(
      {},
      { categories, promos },
      { upsert: true, returnDocument: "after", runValidators: true }
    ).lean<{ categories: unknown[]; promos: unknown[] }>();
    return res.json({ categories: home!.categories, promos: home!.promos });
  } catch (error: any) {
    console.error(error);
    const status = error?.name === "ValidationError" ? 400 : 500;
    return res.status(status).json({ message: "Failed to save homepage sections" });
  }
}
