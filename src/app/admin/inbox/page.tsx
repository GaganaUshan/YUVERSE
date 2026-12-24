import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { listAdminContactMessages } from "@/services/cms/queries";
import { InboxClient } from "./InboxClient";

export const metadata: Metadata = {
  title: "Editorial Inbox",
};

export default async function AdminInboxPage() {
  const messages = await listAdminContactMessages();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Correspondence"
        title="Editorial & Contact Inbox"
        subtitle="Review reader support inquiries, rights questions, and manuscript submission pitches sent from /contact and /submissions."
      />
      <InboxClient messages={messages} />
    </div>
  );
}
