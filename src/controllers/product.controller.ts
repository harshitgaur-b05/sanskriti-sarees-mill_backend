import { Request, Response } from "express";
import { Product } from "../models/Product.js";

export async function getProducts(req: Request, res: Response) {
  try {
    const includeDrafts = req.query.includeDrafts === "1";
    const filter = includeDrafts ? {} : { status: { $ne: "draft" } };
    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    return res.json(products);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to fetch products" });
  }
}

export async function getProduct(req: Request, res: Response) {
  try {
    const idParam = req.params.id;
    const id = (Array.isArray(idParam) ? idParam[0] : idParam)?.trim();
    let product = null;
    if (id && typeof id === "string" && id.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(id);
    }
    if (!product && id) {
      product = await Product.findOne({ slug: id });
    }
    if (!product || (product.status === "draft" && req.query.includeDrafts !== "1")) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    return res.json(product);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to fetch product" });
  }
}

export const MIN_PRODUCT_IMAGES = 3;

// Trim, drop empties and duplicates, keep order (first image = cover)
function cleanList(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of input) {
    const text = typeof v === "string" ? v.trim() : "";
    if (text && !seen.has(text)) {
      seen.add(text);
      out.push(text);
    }
  }
  return out;
}

export async function createProduct(req: Request, res: Response) {
  try {
    const {
      name,
      slug,
      description,
      price,
      originalPrice,
      quoteOnly,
      stock,
      image,
      images,
      category,
      isBestSeller,
      status,
      sku,
      occasion,
      productType,
      weddingEvents,
      isGift,
      washCare,
      sareeDimension,
      blouseType,
      blouseDimension,
      kurtaDimension,
      salwarDimension,
      dupattaDimension,
      craft,
      colors,
      similarPieces
    } = req.body;

    // Accept legacy single `image` by folding it into the gallery
    const galleryImages = cleanList(images?.length ? images : image ? [image] : []);
    if (galleryImages.length < MIN_PRODUCT_IMAGES) {
      return res.status(400).json({
        message: `At least ${MIN_PRODUCT_IMAGES} product images are required (received ${galleryImages.length}).`
      });
    }

    const generatedSlug =
      (slug?.trim()) ||
      name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

    const product = await Product.create({
      name,
      slug: generatedSlug,
      description,
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      quoteOnly: Boolean(quoteOnly),
      stock: Number(stock || 0),
      image: galleryImages[0],
      images: galleryImages,
      category,
      isBestSeller: Boolean(isBestSeller),
      status: status === "draft" ? "draft" : "active",
      sku,
      occasion,
      productType,
      weddingEvents: cleanList(weddingEvents),
      isGift: Boolean(isGift),
      washCare,
      sareeDimension,
      blouseType,
      blouseDimension,
      kurtaDimension,
      salwarDimension,
      dupattaDimension,
      craft,
      colors: Array.isArray(colors) ? colors : [],
      similarPieces: Array.isArray(similarPieces) ? similarPieces : []
    });

    return res.status(201).json(product);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to create product" });
  }
}

export async function updateProduct(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const data = { ...req.body };
    if (data.price !== undefined) data.price = Number(data.price);
    if (data.originalPrice !== undefined && data.originalPrice !== "") data.originalPrice = Number(data.originalPrice);
    if (data.quoteOnly !== undefined) data.quoteOnly = Boolean(data.quoteOnly);
    if (data.stock !== undefined) data.stock = Number(data.stock);
    if (data.isBestSeller !== undefined) data.isBestSeller = Boolean(data.isBestSeller);

    if (data.weddingEvents !== undefined) data.weddingEvents = cleanList(data.weddingEvents);

    // Only enforce the image minimum when images are part of the update,
    // so quick edits (e.g. stock) on older products still work.
    if (data.images !== undefined) {
      const galleryImages = cleanList(data.images);
      if (galleryImages.length < MIN_PRODUCT_IMAGES) {
        return res.status(400).json({
          message: `At least ${MIN_PRODUCT_IMAGES} product images are required (received ${galleryImages.length}).`
        });
      }
      data.images = galleryImages;
      data.image = galleryImages[0];
    }

    const product = await Product.findByIdAndUpdate(id, data, { new: true });
    if (!product) return res.status(404).json({ message: "Product not found" });
    return res.json(product);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to update product" });
  }
}

// Quick stock change: { delta: -1 } to adjust, or { set: 0 } to set exactly.
export async function updateStock(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { delta, set } = req.body ?? {};
    let product;
    if (set !== undefined) {
      const value = Math.max(0, Math.floor(Number(set)));
      if (!Number.isFinite(value)) return res.status(400).json({ message: "Invalid stock value" });
      product = await Product.findByIdAndUpdate(id, { $set: { stock: value } }, { new: true });
    } else if (delta !== undefined) {
      const d = Math.floor(Number(delta));
      if (!Number.isFinite(d)) return res.status(400).json({ message: "Invalid delta" });
      // Atomic and never goes below zero
      product = await Product.findOneAndUpdate(
        d < 0 ? { _id: id, stock: { $gte: -d } } : { _id: id },
        { $inc: { stock: d } },
        { new: true }
      );
      if (!product) {
        const exists = await Product.exists({ _id: id });
        if (!exists) return res.status(404).json({ message: "Product not found" });
        product = await Product.findByIdAndUpdate(id, { $set: { stock: 0 } }, { new: true });
      }
    } else {
      return res.status(400).json({ message: "Provide `set` or `delta`" });
    }
    if (!product) return res.status(404).json({ message: "Product not found" });
    return res.json(product);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to update stock" });
  }
}

// Bulk update. Body: { updates: [{ id?|sku?|slug?, stock?, stockDelta?, price?, originalPrice?, status? }] }
export async function bulkUpdate(req: Request, res: Response) {
  try {
    const updates = Array.isArray(req.body?.updates) ? req.body.updates : [];
    if (updates.length === 0) return res.status(400).json({ message: "No updates provided" });
    if (updates.length > 1000) return res.status(400).json({ message: "Too many rows (max 1000)" });

    const ops: any[] = [];
    const notFound: string[] = [];
    const invalid: string[] = [];

    for (const u of updates) {
      let filter: any = null;
      let label = "";
      if (u.id && /^[0-9a-fA-F]{24}$/.test(String(u.id))) { filter = { _id: u.id }; label = String(u.id); }
      else if (u.sku && String(u.sku).trim()) { filter = { sku: String(u.sku).trim() }; label = `SKU ${u.sku}`; }
      else if (u.slug && String(u.slug).trim()) { filter = { slug: String(u.slug).trim() }; label = String(u.slug); }
      if (!filter) { invalid.push("row without id/sku/slug"); continue; }

      const $set: any = {};
      const $inc: any = {};
      const num = (v: any) => (v === "" || v === null || v === undefined ? NaN : Number(v));
      if (u.stock !== undefined && Number.isFinite(num(u.stock))) $set.stock = Math.max(0, Math.floor(num(u.stock)));
      if (u.price !== undefined && Number.isFinite(num(u.price)) && num(u.price) >= 0) $set.price = num(u.price);
      if (u.originalPrice !== undefined && Number.isFinite(num(u.originalPrice))) $set.originalPrice = num(u.originalPrice);
      if (u.status === "active" || u.status === "draft") $set.status = u.status;
      if (u.stockDelta !== undefined && Number.isFinite(num(u.stockDelta)) && $set.stock === undefined) {
        $inc.stock = Math.floor(num(u.stockDelta));
      }
      if (!Object.keys($set).length && !Object.keys($inc).length) { invalid.push(label); continue; }

      const update: any = {};
      if (Object.keys($set).length) update.$set = $set;
      if (Object.keys($inc).length) update.$inc = $inc;
      ops.push({ filter, update, label });
    }

    let updated = 0;
    for (const op of ops) {
      const r = await Product.updateOne(op.filter, op.update);
      if (r.matchedCount === 0) notFound.push(op.label);
      else updated += 1;
      // Clamp any negative result from a stockDelta
      if (op.update.$inc) await Product.updateOne({ ...op.filter, stock: { $lt: 0 } }, { $set: { stock: 0 } });
    }
    return res.json({ updated, notFound, invalid });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Bulk update failed" });
  }
}

// Copy a product as a draft with 0 stock so the owner only changes what differs.
export async function duplicateProduct(req: Request, res: Response) {
  try {
    const source = await Product.findById(req.params.id);
    if (!source) return res.status(404).json({ message: "Product not found" });
    const obj: any = source.toObject();
    delete obj._id;
    delete obj.id;
    delete obj.createdAt;
    delete obj.updatedAt;
    delete obj.__v;

    const baseSlug = `${source.slug}-copy`;
    let slug = baseSlug;
    for (let n = 2; await Product.exists({ slug }); n++) slug = `${baseSlug}-${n}`;

    const copy = await Product.create({
      ...obj,
      name: `${source.name} (Copy)`,
      slug,
      sku: "",
      stock: 0,
      status: "draft",
      isBestSeller: false
    });
    return res.status(201).json(copy);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to duplicate product" });
  }
}

export async function deleteProduct(req: Request, res: Response) {
  try {
    const { id } = req.params;
    await Product.findByIdAndDelete(id);
    return res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to delete product" });
  }
}

export async function seedProducts(req: Request, res: Response) {
  try {
    const sampleSarees = [
      {
        name: "Royal Kanjivaram Silk Saree",
        slug: "royal-kanjivaram-silk-saree",
        description: "Exquisite handwoven Kanjivaram silk saree with intricate pure zari borders and rich pallu, perfect for weddings and festivities.",
        price: 14999,
        stock: 15,
        image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=800",
        category: "Kanjivaram",
        isBestSeller: true
      },
      {
        name: "Banarasi Zari Work Saree",
        slug: "banarasi-zari-work-saree",
        description: "Traditional Banarasi brocade silk saree adorned with floral jaal pattern and ornate golden thread work.",
        price: 12499,
        stock: 20,
        image: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=800",
        category: "Banarasi",
        isBestSeller: true
      },
      {
        name: "Handcrafted Chanderi Cotton Saree",
        slug: "handcrafted-chanderi-cotton-saree",
        description: "Lightweight and elegant Chanderi saree featuring traditional motifs and a shimmering silver border.",
        price: 4599,
        stock: 35,
        image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=800",
        category: "Chanderi",
        isBestSeller: false
      },
      {
        name: "Classic Bandhani Tie & Dye Saree",
        slug: "classic-bandhani-tie-dye-saree",
        description: "Vibrant Gujarati Bandhani saree crafted on pure georgette fabric with authentic dot patterns.",
        price: 6800,
        stock: 18,
        image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=800",
        category: "Bandhani",
        isBestSeller: true
      },
      {
        name: "Pure Organza Floral Printed Saree",
        slug: "pure-organza-floral-printed-saree",
        description: "Modern sheer organza saree with delicate pastel floral prints and scalloped embroidery edge.",
        price: 5299,
        stock: 25,
        image: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=800",
        category: "Organza",
        isBestSeller: false
      },
      {
        name: "Heritage Tussar Silk Saree",
        slug: "heritage-tussar-silk-saree",
        description: "Rich textured Tussar silk saree with tribal hand-block prints and natural earthy tones.",
        price: 8900,
        stock: 12,
        image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=800",
        category: "Tussar Silk",
        isBestSeller: false
      },
      {
        name: "Bridal Velvet Border Saree",
        slug: "bridal-velvet-border-saree",
        description: "Heavy designer bridal saree with deep red hues, velvet contrast border, and stone embroidery.",
        price: 18500,
        stock: 8,
        image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=800",
        category: "Bridal Wear",
        isBestSeller: true
      },
      {
        name: "Patan Patola Silk Saree",
        slug: "patan-patola-silk-saree",
        description: "Double ikat weave Patan Patola saree showcasing geometric motifs and vibrant double-sided color.",
        price: 24000,
        stock: 5,
        image: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=800",
        category: "Patola",
        isBestSeller: true
      },
      {
        name: "Soft Linen Casual Wear Saree",
        slug: "soft-linen-casual-wear-saree",
        description: "Breathable pure linen saree with minimalist stripe border, ideal for daily sophistication.",
        price: 3499,
        stock: 40,
        image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=800",
        category: "Linen",
        isBestSeller: false
      },
      {
        name: "Paithani Peacock Motif Saree",
        slug: "paithani-peacock-motif-saree",
        description: "Maharashtrian Paithani silk saree featuring signature gold zari pallu decorated with peacock motifs.",
        price: 16200,
        stock: 10,
        image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=800",
        category: "Paithani",
        isBestSeller: true
      }
    ];

    await Product.deleteMany({});
    const created = await Product.insertMany(sampleSarees);

    return res.status(201).json({
      message: "Successfully seeded 10 sarees!",
      count: created.length
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to seed products" });
  }
}