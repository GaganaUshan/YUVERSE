import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/permissions/rbac";

export async function GET() {
  const user = await getCurrentUserContext();
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  return NextResponse.json(
    {
      authenticated: true,
      id: user.id,
      email: user.email,
      roles: user.roles,
      permissionCount: user.permissions.length,
    },
    { status: 200 },
  );
}
