import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { CloudinaryUploader } from "./CloudinaryUploader";

export const metadata: Metadata = {
  title: "Media Library CMS",
};

export default function AdminMediaPage() {
  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Media Library (Cloudinary)"
        subtitle="Upload public covers, author portraits, character artwork, and promotional banners via signed server parameters."
      />
      <CloudinaryUploader />
    </div>
  );
}
