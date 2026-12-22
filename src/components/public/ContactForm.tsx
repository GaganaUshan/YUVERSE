"use client";

import { useActionState } from "react";
import { submitContactAction } from "@/services/public/actions";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function ContactForm({ defaultCategory = "general" }: { defaultCategory?: string }) {
  const [state, formAction, isPending] = useActionState(submitContactAction, null);

  return (
    <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {state?.message && (
        <div
          role={state.success ? "status" : "alert"}
          style={{
            padding: "0.85rem 1rem",
            borderRadius: "var(--radius-md)",
            background: state.success ? "var(--status-success-bg)" : "var(--status-danger-bg)",
            color: state.success ? "var(--status-success)" : "var(--status-danger)",
            fontSize: "0.875rem",
          }}
        >
          {state.message}
        </div>
      )}

      <Input id="contact-name" name="name" label="Your Name" required error={state?.fieldErrors?.name?.[0]} />
      <Input id="contact-email" name="email" type="email" label="Email Address" required error={state?.fieldErrors?.email?.[0]} />
      <Select
        id="contact-category"
        name="category"
        label="Inquiry Type"
        defaultValue={defaultCategory}
        options={[
          { value: "general", label: "General Inquiry" },
          { value: "submission", label: "Author Manuscript Submission" },
          { value: "support", label: "Reader & Order Support" },
          { value: "rights", label: "Licensing & Rights" },
        ]}
      />
      <Input id="contact-subject" name="subject" label="Subject" required error={state?.fieldErrors?.subject?.[0]} />
      <Textarea
        id="contact-message"
        name="message"
        label="Message"
        placeholder="Tell us about your inquiry or manuscript..."
        required
        error={state?.fieldErrors?.message?.[0]}
      />
      <Button type="submit" variant="primary" isLoading={isPending}>
        Send Message
      </Button>
    </form>
  );
}
