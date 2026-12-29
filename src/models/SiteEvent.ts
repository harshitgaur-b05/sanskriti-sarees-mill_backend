import mongoose from "mongoose";

// One visit, click or form step on the shop. No names, numbers or visitor ids are kept.
const siteEventSchema = new mongoose.Schema({
  name: { type: String, required: true },
  path: { type: String, default: "/" },
  form: { type: String },
  // MongoDB deletes each record after 180 days
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 180 },
});

export const SiteEvent = mongoose.models.SiteEvent || mongoose.model("SiteEvent", siteEventSchema);
