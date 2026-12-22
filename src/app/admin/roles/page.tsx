import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { listAdminUsersWithRoles } from "@/services/cms/queries";
import { RoleManagerClient } from "./RoleManagerClient";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Users & RBAC Roles",
};

export default async function AdminRolesPage() {
  const users = await listAdminUsersWithRoles();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Access Control"
        title="Users & Role Assignments"
        subtitle="Super Admin console for assigning Reader, Author, Publishing Admin, Finance Admin, and Super Admin roles."
      />
      <Card variant="surface" padding="md">
        {users.length === 0 ? (
          <EmptyState
            title="No Users Loaded"
            description="Connect Supabase in .env.local to view and manage user role assignments."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role Assignments</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.full_name || "Unnamed User"}</strong>
                      <div className={styles.mutedCell}>{u.email}</div>
                    </td>
                    <td>
                      <RoleManagerClient userId={u.id} currentRoles={u.roles} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
