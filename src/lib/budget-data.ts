import { createClient } from "@/lib/supabase/server";
import type { ProjectRow, SubprojectRow } from "@/lib/project-data";

export type BudgetItemRow = {
  id: string;
  subproject_id: string;
  code: string | null;
  name: string;
  amount: number;
  purpose: string | null;
  keywords: string[];
  created_at: string;
};

export async function getBudgetPageData() {
  const supabase = await createClient();

  const { data: projects, error: projectError } = await supabase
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

  if (projectError) {
    throw new Error(`讀取計畫資料失敗：${projectError.message}`);
  }

  const { data: budgetItems, error: budgetError } = await supabase
    .from("budget_items")
    .select(`
      id,
      subproject_id,
      code,
      name,
      amount,
      purpose,
      keywords,
      created_at
    `)
    .order("created_at", { ascending: true });

  if (budgetError) {
    throw new Error(`讀取概算表資料失敗：${budgetError.message}`);
  }

  return {
    projects: (projects ?? []) as ProjectRow[],
    budgetItems: (budgetItems ?? []) as BudgetItemRow[]
  };
}

export function flattenSubprojects(projects: ProjectRow[]) {
  return projects.flatMap((project) =>
    (project.subprojects ?? []).map((subproject: SubprojectRow) => ({
      ...subproject,
      projectId: project.id,
      projectName: project.name,
      schoolYear: project.school_year
    }))
  );
}
