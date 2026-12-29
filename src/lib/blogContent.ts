import sanitizeHtml from "sanitize-html";
import cloudinary from "./cloudinary.js";

export class BlogInputError extends Error {}

const text = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);

export const cleanHtml = (v: unknown) =>
  sanitizeHtml(text(v, 20000).replace(/\r?\n/g, "<br>"), {
    allowedTags: ["b", "strong", "i", "em", "u", "a", "br"],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }) },
  });

/** Images must be ones uploaded to the shop's own Cloudinary account. */
export function cloudinaryUrl(v: unknown): string {
  const url = text(v, 1000);
  const prefix = `https://res.cloudinary.com/${cloudinary.config().cloud_name}/image/upload/`;
  if (!url.startsWith(prefix) || /[\s"'<>]/.test(url)) {
    throw new BlogInputError(`Images must be Cloudinary links starting with ${prefix}`);
  }
  return url;
}

export const slugify = (v: string) =>
  v.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\u0900-\u097f]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);

function cleanBlock(b: any) {
  switch (b?.type) {
    case "paragraph": {
      const html = cleanHtml(b.html);
      return html ? { type: "paragraph", html } : null;
    }
    case "subheading": {
      const value = text(b.text);
      return value ? { type: "subheading", text: value } : null;
    }
    case "list": {
      const items = list(b.items).map(cleanHtml).filter(Boolean);
      return items.length ? { type: "list", ordered: Boolean(b.ordered), items } : null;
    }
    case "table": {
      const rows = list(b.rows).slice(0, 200).map((r) => list(r).slice(0, 12).map(cleanHtml)).filter((r) => r.some(Boolean));
      return rows.length ? { type: "table", rows } : null;
    }
    case "image": {
      const alt = text(b.alt);
      if (!alt) throw new BlogInputError("Every image needs alt text");
      return {
        type: "image",
        url: cloudinaryUrl(b.url),
        alt,
        caption: text(b.caption),
        size: b.size === "medium" ? "medium" : "full",
        width: Number(b.width) || undefined,
        height: Number(b.height) || undefined,
      };
    }
    default:
      return null;
  }
}

/** Turns what the editor sends into what is stored. Unknown fields are dropped. */
export function cleanBlog(body: any) {
  const title = text(body.title);
  if (!title) throw new BlogInputError("Title is required");
  const category = text(body.category, 60);
  if (!category) throw new BlogInputError("Category is required");
  const slug = slugify(text(body.slug) || title);
  if (!slug) throw new BlogInputError("Please enter a slug using letters or numbers");

  const hero = body.heroImage?.url
    ? { url: cloudinaryUrl(body.heroImage.url), alt: text(body.heroImage.alt) || title, publicId: text(body.heroImage.publicId) }
    : { url: "", alt: "", publicId: "" };

  return {
    title,
    slug,
    category,
    intro: text(body.intro, 3000),
    excerpt: text(body.excerpt, 400).split(/\s+/).slice(0, 30).join(" "),
    tags: list(body.tags).map((t) => text(t, 40)).filter(Boolean),
    author: text(body.author, 80) || "Sanskriti Sarees Mill",
    heroImage: hero,
    sections: list(body.sections)
      .map((s) => ({ heading: text(s?.heading), blocks: list(s?.blocks).map(cleanBlock).filter(Boolean) }))
      .filter((s) => s.heading || s.blocks.length),
    faqs: list(body.faqs)
      .map((f) => ({ question: text(f?.question), answer: cleanHtml(f?.answer) }))
      .filter((f) => f.question && f.answer),
    seoTitle: text(body.seoTitle, 120),
    seoDescription: text(body.seoDescription, 320),
    productIds: list(body.productIds).map((id) => text(id, 24)).filter(Boolean).slice(0, 8),
    isActive: body.isActive === true,
    priority: Number(body.priority) || 0,
  };
}

/** Shapes a stored post for reading, including posts written before sections existed. */
export function presentBlog(doc: any) {
  const post = doc.toJSON();
  const { content, image, ...rest } = post;
  if (!rest.sections?.length && content) {
    rest.sections = [{ heading: "", blocks: [{ type: "paragraph", html: cleanHtml(content) }] }];
  }
  if (!rest.heroImage?.url && image) rest.heroImage = { url: image, alt: rest.title };
  const words = JSON.stringify([rest.intro, rest.sections, rest.faqs])
    .replace(/<[^>]*>|https?:\/\/[^"\s]+/g, " ")
    .split(/\s+/).length;
  return { ...rest, slug: rest.slug || String(rest._id), readMinutes: Math.max(1, Math.round(words / 200)) };
}
