import { Request, Response } from "express";
import cloudinary, { uploadToCloudinary } from "../lib/cloudinary.js";

/** Lets the admin panel send large files (videos) straight to Cloudinary, past the server's body limit. */
export function createUploadSignature(_req: Request, res: Response) {
  const { cloud_name, api_key, api_secret } = cloudinary.config();
  const folder = "sanskriti_home";
  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, api_secret!);
  return res.json({ cloudName: cloud_name, apiKey: api_key, folder, timestamp, signature });
}

export async function handleImageUpload(req: Request, res: Response) {
  try {
    const { image, folder } = req.body;

    if (!image) {
      return res.status(400).json({ message: "Image data (URL or Base64 string) is required" });
    }

    const folderName = folder || "sanskriti_sarees";
    const result = await uploadToCloudinary(image, folderName);

    return res.status(200).json({
      success: true,
      url: result.url,
      public_id: result.public_id,
    });
  } catch (error: any) {
    console.error("Image upload failed:", error);
    return res.status(500).json({
      message: "Cloudinary image upload failed",
      error: error?.message || "Internal server error",
    });
  }
}
