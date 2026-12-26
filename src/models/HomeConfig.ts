import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    targetUrl: { type: String, default: "/products" },
    mediaUrl: { type: String, default: "" },
  },
  { _id: false }
);

const promoSchema = new mongoose.Schema(
  {
    eyebrow: { type: String, default: "" },
    title: { type: String, required: true },
    text: { type: String, default: "" },
    buttonLabel: { type: String, default: "Shop now" },
    targetUrl: { type: String, default: "/products" },
    mediaUrl: { type: String, default: "" },
  },
  { _id: false }
);

const homeConfigSchema = new mongoose.Schema(
  {
    categories: [categorySchema],
    promos: [promoSchema],
  },
  { timestamps: true }
);

export const HomeConfig = mongoose.models.HomeConfig || mongoose.model("HomeConfig", homeConfigSchema);
