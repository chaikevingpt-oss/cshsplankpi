import { createClient } from "@/lib/supabase/server";

type ProjectRow = {
  id: string;
  name: string;
  school_year: string | null;
};

type SubprojectRow = {
  id: string;
  name: string;
  project_id: string;
};

type BudgetItemRow = {
  id: string;
  subproject_id: string;
  amount: number;
};

type ExpenseRow = {
  id: string;
  subproject_id: string;
  amount: number;
  created_at: string;
  summary: string | null;
  raw_note: string | null;
};

export async function getDashboardData() {
  const supabase = await createClient();

  const [{ data: projects, error: projectError }, { data: subprojects, error: subprojectError }, { data: budgetItems, error: budgetError }, { data: expenses, error: expenseError }] =
    await Promise.all([
      supabase.from("projects").select("id, name, school_year").order("created_at", { ascending: true }),
      supabase.from("subprojects").select("id, name, project_id").order("created_at", { ascending: true }),
      supabase.from("budget_items").select("id, subproject_id, amount"),
      supabase
        .from("expenses")
        .select("id, subproject_id, amount, created_at, summary, raw_note")
        .order("created_at", { ascending: false })
        .limit(10)
    ]);

  if (projectError) {
    throw new Error(`讀取 projects 失敗：${projectError.message}`);
  }
  if (subprojectError) {
    throw new Error(`讀取 subprojects 失敗：${subprojectError.message}`);
  }
  if (budgetError) {
    throw new Error(`讀取 budget_items 失敗：${budgetError.message}`);
  }
  if (expenseError) {
    throw new Error(`讀取 expenses 失敗：${expenseError.message}`);
  }

  const projectRows = (projects ?? []) as ProjectRow[];
  const subprojectRows = (subprojects ?? []) as SubprojectRow[];
  const budgetRows = (budgetItems ?? []) as BudgetItemRow[];
  const expenseRows = (expenses ?? []) as ExpenseRow[];

  const totalBudget = budgetRows.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalSpent = expenseRows.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const subprojectSummaries = subprojectRows.map((subproject) => {
    const project = projectRows.find((item) => item.id === subproject.project_id);
    const scopedBudgets = budgetRows.filter((item) => item.subproject_id === subproject.id);
    const scopedExpenses = expenseRows.filter((item) => item.subproject_id === subproject.id);
    const budget = scopedBudgets.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const spent = scopedExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const utilization = budget === 0 ? 0 : (spent / budget) * 100;

    return {
      id: subproject.id,
      name: subproject.name,
      projectName: project?.name ?? "未分類計畫",
      budget,
      spent,
      utilization,
      expenseCount: scopedExpenses.length
    };
  });

  return {
    projectCount: projectRows.length,
    subprojectCount: subprojectRows.length,
    budgetItemCount: budgetRows.length,
    totalBudget,
    totalSpent,
    utilization: totalBudget === 0 ? 0 : (totalSpent / totalBudget) * 100,
    subprojectSummaries,
    recentExpenses: expenseRows
  };
}
