import mongoose from "mongoose";

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, lowercase: true, unique: true, sparse: true },
    intro: { type: String, default: "" },
    excerpt: { type: String, default: "" },
    category: { type: String },
    tags: { type: [String], default: [] },
    author: { type: String, default: "Sanskriti Sarees Mill" },
    heroImage: { url: String, alt: String, publicId: String },
    // Cleaned by lib/blogContent before saving; blocks keep the editor's order
    sections: { type: [{ _id: false, heading: String, blocks: [mongoose.Schema.Types.Mixed] }], default: [] },
    faqs: { type: [{ _id: false, question: String, answer: String }], default: [] },
    seoTitle: { type: String, default: "" },
    seoDescription: { type: String, default: "" },
    // Products shown at the end of the post; none chosen means the latest ones
    productIds: { type: [String], default: [] },
    isActive: { type: Boolean, default: false },
    priority: { type: Number, default: 0 },
    publishDate: { type: Date },
    // Posts written before sections existed
    content: { type: String },
    image: { type: String },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

blogSchema.index({ isActive: 1, publishDate: -1 });
blogSchema.index({ category: 1 });

export const Blog = mongoose.models.Blog || mongoose.model("Blog", blogSchema);
