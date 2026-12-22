import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { CloudinaryUploader } from "@/app/admin/media/CloudinaryUploader";

export const metadata: Metadata = {
  title: "Media Library — Author Studio",
};

export default function AuthorMediaPage() {
  return (
    <div>
      <AdminPageHeader
        eyebrow="Public Artwork"
        title="Author Media Library"
        subtitle="Upload book covers, character portraits, and author headshots via signed Cloudinary parameters."
      />
      <CloudinaryUploader />
    </div>
  );
}
