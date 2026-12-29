import { Router, Request, Response } from "express";
import { Blog } from "../models/Blog.js";
import { auth } from "../middleware/auth.js";
import { BlogInputError, cleanBlog, presentBlog } from "../lib/blogContent.js";

// Posts from before drafts existed have no isActive field and were public
const PUBLISHED = { isActive: { $ne: false } };

function fail(res: Response, error: any, message: string) {
  if (error instanceof BlogInputError) return res.status(400).json({ message: error.message });
  if (error?.code === 11000) return res.status(400).json({ message: "Another post already uses this slug. Please change it." });
  if (error?.name === "CastError") return res.status(404).json({ message: "Post not found" });
  console.error(error);
  return res.status(500).json({ message });
}

export const publicBlogRoutes = Router();

publicBlogRoutes.get("/", async (req: Request, res: Response) => {
  try {
    const { category } = req.query;
    const filter = typeof category === "string" && category ? { ...PUBLISHED, category } : PUBLISHED;
    const posts = await Blog.find(filter).sort({ priority: -1, publishDate: -1, createdAt: -1 });
    // Cards need no article body
    return res.json(posts.map((p) => {
      const { sections, faqs, ...summary } = presentBlog(p);
      return summary;
    }));
  } catch (error) {
    return fail(res, error, "Failed to fetch posts");
  }
});

publicBlogRoutes.get("/:slug", async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug);
    const byId = /^[0-9a-f]{24}$/i.test(slug);
    const post = await Blog.findOne({ ...PUBLISHED, ...(byId ? { _id: slug } : { slug: slug.toLowerCase() }) });
    if (!post) return res.status(404).json({ message: "Post not found" });
    return res.json(presentBlog(post));
  } catch (error) {
    return fail(res, error, "Failed to fetch the post");
  }
});

export const adminBlogRoutes = Router();
adminBlogRoutes.use(auth);

adminBlogRoutes.get("/", async (_req, res) => {
  try {
    return res.json((await Blog.find().sort({ createdAt: -1 })).map(presentBlog));
  } catch (error) {
    return fail(res, error, "Failed to fetch posts");
  }
});

adminBlogRoutes.get("/:id", async (req, res) => {
  try {
    const post = await Blog.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    return res.json(presentBlog(post));
  } catch (error) {
    return fail(res, error, "Failed to fetch the post");
  }
});

// The post as it would be saved, without saving it
adminBlogRoutes.post("/preview", (req, res) => {
  try {
    return res.json(presentBlog(new Blog(cleanBlog(req.body ?? {}))));
  } catch (error) {
    return fail(res, error, "Failed to build the preview");
  }
});

adminBlogRoutes.post("/", async (req, res) => {
  try {
    const data = cleanBlog(req.body ?? {});
    const post = await Blog.create({ ...data, publishDate: data.isActive ? new Date() : undefined });
    return res.status(201).json(presentBlog(post));
  } catch (error) {
    return fail(res, error, "Failed to create the post");
  }
});

adminBlogRoutes.put("/:id", async (req, res) => {
  try {
    const post = await Blog.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    // Fields that are not sent (such as when only toggling publish) keep their value
    const data = cleanBlog({ ...presentBlog(post), ...req.body });
    post.set(data);
    // Set the first time the post goes live, then left alone
    if (data.isActive && !post.publishDate) post.publishDate = new Date();
    post.set({ content: undefined, image: undefined });
    await post.save();
    return res.json(presentBlog(post));
  } catch (error) {
    return fail(res, error, "Failed to save the post");
  }
});

adminBlogRoutes.delete("/:id", async (req, res) => {
  try {
    const post = await Blog.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    return res.json({ message: "Post deleted" });
  } catch (error) {
    return fail(res, error, "Failed to delete the post");
  }
});
