import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export interface AuditLogInput {
  actorId: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
  ipHash?: string | null;
}

export async function recordAuditLog(entry: AuditLogInput): Promise<void> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return;
  }

  try {
    const admin = createSupabaseAdminClient();
    await admin.from("audit_logs").insert({
      actor_id: entry.actorId,
      actor_role: entry.actorRole ?? null,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? null,
      before_state: entry.beforeState ?? null,
      after_state: entry.afterState ?? null,
      ip_hash: entry.ipHash ?? null,
    });
  } catch (err) {
    console.error("[Yuverse Audit] Failed to record audit log:", err);
  }
}
