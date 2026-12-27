import mongoose from "mongoose";

const quoteRequestSchema = new mongoose.Schema(
  {
    // Empty for bulk gifting requests, which give a quantity instead
    productId: { type: String, default: "" },
    productName: { type: String, required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    quantity: { type: Number },
    message: { type: String, default: "" },
    status: { type: String, enum: ["new", "contacted"], default: "new" },
  },
  { timestamps: true }
);

export const QuoteRequest =
  mongoose.models.QuoteRequest || mongoose.model("QuoteRequest", quoteRequestSchema);
