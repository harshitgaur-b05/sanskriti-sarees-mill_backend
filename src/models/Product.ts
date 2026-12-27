import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number },
    // Customers call for a quote; the piece cannot be paid for online. price 0 = not shown
    quoteOnly: { type: Boolean, default: false },
    stock: { type: Number, default: 0 },
    // Cover image (always equals images[0]); kept for cart/orders/listing compatibility
    image: { type: String },
    // Gallery: minimum 3 images enforced in the controller
    images: { type: [String], default: [] },
    category: { type: String, required: true },
    // "draft" products are hidden from the storefront and cannot be ordered
    status: { type: String, enum: ["active", "draft"], default: "active" },
    isBestSeller: { type: Boolean, default: false },
    // Array of hex color strings e.g. ["#C0392B", "#2C3E50"]
    colors: { type: [String], default: [] },
    // IDs / slugs of similar products
    similarPieces: { type: [String], default: [] },
    // New Fields for V1 specs
    sku: { type: String, default: "" },
    occasion: { type: String, default: "" },
    // "Saree", "Lehenga"...; empty on older products, which are all sarees
    productType: { type: String, default: "" },
    // Optional: homepage wedding cards this product belongs to
    weddingEvents: { type: [String], default: [] },
    // Listed under "Shop for Gifting"
    isGift: { type: Boolean, default: false },
    washCare: { type: String, default: "" },
    sareeDimension: { type: String, default: "" },
    blouseType: { type: String, default: "" },
    blouseDimension: { type: String, default: "" },
    // Suits
    kurtaDimension: { type: String, default: "" },
    salwarDimension: { type: String, default: "" },
    dupattaDimension: { type: String, default: "" },
    craft: { type: String, default: "" },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

export const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
