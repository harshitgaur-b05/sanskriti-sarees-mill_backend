import { Router, Request, Response } from "express";
import { Product } from "../models/Product.js";
import { QuoteRequest } from "../models/QuoteRequest.js";
import { auth } from "../middleware/auth.js";

const router = Router();
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Public: a shopper asks for a quote on one piece, or for a number of gift pieces
router.post("/", async (req: Request, res: Response) => {
  try {
    const name = text(req.body?.name, 80);
    const phone = text(req.body?.phone, 20);
    const productId = text(req.body?.productId, 24);
    const digits = phone.replace(/\D/g, "").length;
    if (!name || digits < 10 || digits > 13) {
      return res.status(400).json({ message: "Please enter your name and a valid phone number." });
    }
    const quantity = req.body?.quantity === undefined ? undefined : Number(req.body.quantity);
    if (quantity !== undefined && !(Number.isInteger(quantity) && quantity >= 1 && quantity <= 10000)) {
      return res.status(400).json({ message: "Please enter how many pieces you need." });
    }
    const product = /^[0-9a-fA-F]{24}$/.test(productId) ? await Product.findById(productId) : null;
    if (!product && (productId || quantity === undefined)) {
      return res.status(404).json({ message: "This piece is no longer available." });
    }

    await QuoteRequest.create({
      productId,
      productName: product?.name ?? "Bulk gifting",
      quantity,
      name,
      phone,
      message: text(req.body?.message, 500),
    });
    return res.status(201).json({ success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not send your request. Please try again." });
  }
});

router.get("/", auth, async (_req: Request, res: Response) => {
  try {
    return res.json(await QuoteRequest.find().sort({ createdAt: -1 }));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to fetch quote requests" });
  }
});

router.put("/:id/status", auth, async (req: Request, res: Response) => {
  try {
    const status = req.body?.status === "contacted" ? "contacted" : "new";
    const quote = await QuoteRequest.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!quote) return res.status(404).json({ message: "Request not found" });
    return res.json(quote);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to update request" });
  }
});

export default router;
