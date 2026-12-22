"use client";

import { useTransition } from "react";
import { manageUserRoleAction } from "@/services/cms/actions";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import styles from "@/components/dashboards/AdminCommon.module.css";

const ASSIGNABLE_ROLES = [
  "reader",
  "author",
  "publishing_admin",
  "finance_admin",
  "super_admin",
] as const;

export function RoleManagerClient({
  userId,
  currentRoles,
}: {
  userId: string;
  currentRoles: string[];
}) {
  const { pushToast } = useToast();
  const [isPending, startTransition] = useTransition();

  function toggleRole(roleSlug: string, assigned: boolean) {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("userId", userId);
      fd.set("roleSlug", roleSlug);
      fd.set("operation", assigned ? "revoke" : "assign");
      const res = await manageUserRoleAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Roles Updated" : "Role Update Blocked",
        description: res.message,
      });
    });
  }

  return (
    <div className={styles.inlineActions}>
      {ASSIGNABLE_ROLES.map((role) => {
        const assigned = currentRoles.includes(role);
        return (
          <Button
            key={role}
            size="sm"
            variant={assigned ? "primary" : "ghost"}
            disabled={isPending}
            onClick={() => toggleRole(role, assigned)}
          >
            {assigned ? `✓ ${role}` : `+ ${role}`}
          </Button>
        );
      })}
    </div>
  );
}
