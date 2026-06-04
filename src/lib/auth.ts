import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/roles";

type MembershipRow = {
  role: AppRole;
  project_id: string | null;
  subproject_id: string | null;
};

export async function getCurrentSessionProfile() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      roles: [] as AppRole[],
      primaryRole: null as AppRole | null
    };
  }

  const { data: memberships } = await supabase
    .from("memberships")
    .select("role, project_id, subproject_id")
    .eq("user_id", user.id);

  const rows = (memberships ?? []) as MembershipRow[];
  const roles = Array.from(new Set(rows.map((row) => row.role)));
  const primaryRole = pickPrimaryRole(roles);

  return {
    user,
    roles,
    primaryRole
  };
}

function pickPrimaryRole(roles: AppRole[]) {
  const priority: AppRole[] = [
    "system_admin",
    "project_manager",
    "subproject_owner",
    "executor",
    "viewer"
  ];

  return priority.find((role) => roles.includes(role)) ?? null;
}
