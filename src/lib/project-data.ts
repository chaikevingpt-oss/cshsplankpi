import { createClient } from "@/lib/supabase/server";

export type ProjectRow = {
  id: string;
  name: string;
  school_year: string | null;
  owner_unit: string | null;
  description: string | null;
  status: string;
  created_at: string;
  subprojects: SubprojectRow[] | null;
};

export type SubprojectRow = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  created_at: string;
};

export async function getProjectsWithSubprojects() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(`
      id,
      name,
      school_year,
      owner_unit,
      description,
      status,
      created_at,
      subprojects (
        id,
        name,
        description,
        status,
        created_at
      )
    `)
    .order("created_at", { ascending: true })
    .order("created_at", { foreignTable: "subprojects", ascending: true });

  if (error) {
    throw new Error(`讀取計畫資料失敗：${error.message}`);
  }

  return (data ?? []) as ProjectRow[];
}
