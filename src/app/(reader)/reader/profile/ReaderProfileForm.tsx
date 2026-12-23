"use client";

import { useActionState, useState } from "react";
import { ArrowRight, CheckCircle2, Clock, Feather } from "lucide-react";
import {
  requestAuthorAccountAction,
  updateReaderProfileAction,
} from "@/services/reader/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { CloudinaryImageField } from "@/components/ui/CloudinaryImageField";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function ReaderProfileForm({
  email,
  defaultFullName,
  defaultDisplayName,
  defaultAvatarUrl,
  defaultBio,
  defaultCurrency,
  isAuthor,
  authorRequestStatus,
  pendingPenName,
}: {
  email: string;
  defaultFullName: string;
  defaultDisplayName: string;
  defaultAvatarUrl: string;
  defaultBio: string;
  defaultCurrency: "LKR" | "USD";
  isAuthor: boolean;
  authorRequestStatus: "none" | "pending" | "declined";
  pendingPenName: string;
}) {
  const [state, formAction, isPending] = useActionState(updateReaderProfileAction, null);
  const [reqState, reqAction, isRequesting] = useActionState(requestAuthorAccountAction, null);
  const [avatarUrl, setAvatarUrl] = useState(defaultAvatarUrl);

  const effectiveStatus = reqState?.success ? "pending" : authorRequestStatus;

  return (
    <div className={styles.sectionStack}>
      <Card variant="surface" padding="lg">
        <h2 className={styles.sectionTitle}>Personal Details &amp; Profile Photo</h2>
        {state?.message && (
          <div className={state.success ? styles.alertSuccess : styles.alertError}>
            {state.message}
          </div>
        )}
        <form action={formAction} className={styles.formGrid}>
          <div className={styles.fullSpan}>
            <CloudinaryImageField
              id="prof-avatar"
              name="avatarUrl"
              label="Profile Photo"
              folder="yuverse/avatars"
              aspect="square"
              value={avatarUrl}
              onChange={setAvatarUrl}
            />
          </div>
          <Input
            id="prof-email"
            label="Account Email"
            value={email}
            disabled
          />
          <Input
            id="prof-name"
            name="fullName"
            label="Full Name"
            defaultValue={defaultFullName}
            required
            error={state?.fieldErrors?.fullName?.[0]}
          />
          <Input
            id="prof-display"
            name="displayName"
            label="Display Name (Shown on Reviews)"
            defaultValue={defaultDisplayName}
            required
            error={state?.fieldErrors?.displayName?.[0]}
          />
          <Select
            id="prof-currency"
            name="preferredCurrency"
            label="Preferred Bookstore Currency"
            defaultValue={defaultCurrency}
            options={[
              { value: "LKR", label: "Sri Lankan Rupee (LKR)" },
              { value: "USD", label: "US Dollar (USD)" },
            ]}
          />
          <div className={styles.fullSpan}>
            <Textarea
              id="prof-bio"
              name="bio"
              label="About You / Reader Bio (Optional)"
              defaultValue={defaultBio}
            />
          </div>
          <div className={styles.fullSpan}>
            <Button type="submit" variant="primary" isLoading={isPending}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>

      {/* Request to Become an Author */}
      <Card variant="surface" padding="lg">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
            <Feather size={18} style={{ display: "inline", verticalAlign: "text-bottom", marginRight: 6 }} />
            Become a Yuverse Author
          </h2>
          {isAuthor && <Badge tone="success">Author Active</Badge>}
          {!isAuthor && effectiveStatus === "pending" && <Badge tone="warning">Request Under Review</Badge>}
        </div>

        {isAuthor ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <p className={styles.mutedCell} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={16} style={{ color: "var(--status-success)" }} />
              Your account is enabled as a Yuverse Author. You can draft books, create universes and
              series, upload manuscripts, and track royalties in Author Studio.
            </p>
            <div>
              <Button href="/author/dashboard" variant="primary" size="sm">
                Open Author Studio <ArrowRight size={14} />
              </Button>
            </div>
          </div>
        ) : effectiveStatus === "pending" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <p className={styles.mutedCell} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Clock size={16} style={{ color: "var(--accent-gold)" }} />
              Your author application{pendingPenName ? ` as "${pendingPenName}"` : ""} is currently
              under review by the Yuverse editorial board. Once approved, Author Studio will unlock
              automatically on your account.
            </p>
          </div>
        ) : (
          <>
            <p className={styles.mutedCell} style={{ marginBottom: "1rem" }}>
              Want to publish your own books, series, and fictional universes on Yuverse? Submit an
              author request below—once approved by our editorial team, Author Studio will unlock on
              your account.
            </p>
            {reqState?.message && (
              <div className={reqState.success ? styles.alertSuccess : styles.alertError}>
                {reqState.message}
              </div>
            )}
            <form action={reqAction} className={styles.formGrid}>
              <Input
                id="req-pen"
                name="penName"
                label="Desired Pen Name"
                defaultValue={defaultDisplayName || defaultFullName}
                required
                error={reqState?.fieldErrors?.penName?.[0]}
              />
              <Input
                id="req-country"
                name="country"
                label="Country"
                placeholder="Sri Lanka"
              />
              <div className={styles.fullSpan}>
                <Textarea
                  id="req-bio"
                  name="shortBio"
                  label="Short Author Bio"
                  placeholder="Tell readers a little about yourself and your writing style."
                  required
                  error={reqState?.fieldErrors?.shortBio?.[0]}
                />
              </div>
              <div className={styles.fullSpan}>
                <Textarea
                  id="req-pitch"
                  name="pitch"
                  label="What Do You Plan to Publish?"
                  placeholder="Share a brief overview of your book, series, or fictional universe."
                  required
                  error={reqState?.fieldErrors?.pitch?.[0]}
                />
              </div>
              <div className={styles.fullSpan}>
                <Button type="submit" variant="primary" isLoading={isRequesting}>
                  <Feather size={14} /> Send Author Request
                </Button>
              </div>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}
