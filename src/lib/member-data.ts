import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/roles";

type UserRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  is_active: boolean;
  created_at: string;
};

type MembershipRow = {
  id: string;
  user_id: string;
  project_id: string | null;
  subproject_id: string | null;
  role: AppRole;
  created_at: string;
};

type ProjectLookupRow = {
  id: string;
  name: string;
};

type SubprojectLookupRow = {
  id: string;
  project_id: string;
  name: string;
};

export type MembershipDetailRow = {
  id: string;
  role: AppRole;
  created_at: string;
  user_id: string;
  project_id: string | null;
  subproject_id: string | null;
  user: UserRow | null;
  project: ProjectLookupRow | null;
  subproject: SubprojectLookupRow | null;
};

export async function getMembershipManagementData() {
  const supabase = await createClient();

  const { data: users, error: usersError } = await supabase
    .from("users")
    .select("id, email, display_name, is_active, created_at")
    .order("created_at", { ascending: true });

  if (usersError) {
    throw new Error(`讀取帳號清單失敗：${usersError.message}`);
  }

  const { data: memberships, error: membershipsError } = await supabase
    .from("memberships")
    .select("id, user_id, project_id, subproject_id, role, created_at")
    .order("created_at", { ascending: true });

  if (membershipsError) {
    throw new Error(`讀取權限資料失敗：${membershipsError.message}`);
  }

  const { data: projectLookups, error: projectError } = await supabase
    .from("projects")
    .select("id, name");

  if (projectError) {
    throw new Error(`讀取計畫對照資料失敗：${projectError.message}`);
  }

  const { data: subprojectLookups, error: subprojectError } = await supabase
    .from("subprojects")
    .select("id, project_id, name");

  if (subprojectError) {
    throw new Error(`讀取子計畫對照資料失敗：${subprojectError.message}`);
  }

  const userMap = new Map((users ?? []).map((row) => [row.id, row as UserRow]));
  const projectMap = new Map((projectLookups ?? []).map((row) => [row.id, row as ProjectLookupRow]));
  const subprojectMap = new Map((subprojectLookups ?? []).map((row) => [row.id, row as SubprojectLookupRow]));

  const membershipDetails = ((memberships ?? []) as MembershipRow[]).map((row) => ({
    ...row,
    user: userMap.get(row.user_id) ?? null,
    project: row.project_id ? projectMap.get(row.project_id) ?? null : null,
    subproject: row.subproject_id ? subprojectMap.get(row.subproject_id) ?? null : null
  }));

  return {
    users: (users ?? []) as UserRow[],
    memberships: membershipDetails
  };
}
