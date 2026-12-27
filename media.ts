import { createHash } from "node:crypto";
export async function storeImage(file: string) {
  if (!file.startsWith("data:")) return file;
  const {
    CLOUDINARY_CLOUD_NAME: cloud,
    CLOUDINARY_API_SECRET: secret,
    CLOUDINARY_API_KEY: key,
  } = process.env;
  if (!cloud || !secret || !key) {
    if (process.env.VERCEL || process.env.NODE_ENV === "production")
      throw Error("Configure Cloudinary for uploads");
    return file;
  }
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHash("sha256")
    .update("timestamp=" + timestamp + secret)
    .digest("hex");
  const response = await fetch(
    "https://api.cloudinary.com/v1_1/" +
      encodeURIComponent(cloud) +
      "/image/upload",
    {
      method: "POST",
      body: new URLSearchParams({ timestamp, signature, api_key: key, file }),
    },
  );
  const result = await response.json();
  if (!response.ok || !result.secure_url) throw Error("Image upload failed");
  return result.secure_url as string;
}
