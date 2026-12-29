import { Router } from "express";
import { SiteEvent } from "../models/SiteEvent.js";
import { auth } from "../middleware/auth.js";

const NAMES = ["page_view", "whatsapp_click", "call_click", "form_begin", "form_attempt", "generate_lead"];
const FORMS = ["quote", "bulk_gifting", "checkout", "contact"];

export const publicEventRoutes = Router();

publicEventRoutes.post("/", async (req, res) => {
  try {
    const { name, path, form } = req.body ?? {};
    if (!NAMES.includes(name) || typeof path !== "string" || !path.startsWith("/")) return res.status(400).end();
    await SiteEvent.create({ name, path: path.split(/[?#]/)[0].slice(0, 200), form: FORMS.includes(form) ? form : undefined });
    return res.status(204).end();
  } catch (error) {
    console.error(error);
    return res.status(500).end();
  }
});

export const adminEventRoutes = Router();

adminEventRoutes.get("/", auth, async (req, res) => {
  try {
    const days = [1, 7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 7;
    const rows = await SiteEvent.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - days * 86400000) } } },
      { $group: { _id: { name: "$name", path: "$path", form: "$form" }, count: { $sum: 1 } } },
    ]);
    return res.json(rows.map((r) => ({ ...r._id, count: r.count })));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not load visitor activity" });
  }
});
