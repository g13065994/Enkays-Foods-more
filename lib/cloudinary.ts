import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { logger } from "@/lib/logger";
import { ApiError } from "@/lib/api";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

function assertConfigured() {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new ApiError("MEDIA_NOT_CONFIGURED", "Photo uploads are not set up. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to the site's environment variables, then redeploy.", 503);
  }
}

export async function uploadMedia(input: string | Buffer, folder = "enkays/products") {
  assertConfigured();
  try {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const options = { folder, resource_type: "image" as const };
      if (Buffer.isBuffer(input)) {
        const stream = cloudinary.uploader.upload_stream(options, (error, response) => {
          if (error) reject(error);
          else resolve(response as UploadApiResponse);
        });
        stream.end(input);
      } else {
        cloudinary.uploader.upload(input, options).then(resolve).catch(reject);
      }
    });
    return { publicId: result.public_id, url: result.url, secureUrl: result.secure_url, width: result.width, height: result.height, format: result.format, bytes: result.bytes };
  } catch (error) {
    logger.error("Cloudinary upload failed", { error: error instanceof Error ? error.message : "unknown" });
    throw new ApiError("MEDIA_UPLOAD_FAILED", "Cloudinary rejected the upload. Check your Cloudinary keys and try another photo.", 502);
  }
}

export async function deleteMedia(publicId: string) {
  assertConfigured();
  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (error) {
    logger.error("Cloudinary deletion failed", { publicId, error: error instanceof Error ? error.message : "unknown" });
    throw new ApiError("MEDIA_DELETE_FAILED", "Cloudinary could not delete the photo. Try again.", 502);
  }
}

export default cloudinary;
