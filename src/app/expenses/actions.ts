"use server";

import { revalidatePath } from "next/cache";

import { getCurrentSessionProfile } from "@/lib/auth";
import { getBudgetPageData } from "@/lib/budget-data";
import { createClient } from "@/lib/supabase/server";
import { encodedRedirect } from "@/lib/utils";

export async function createExpenseRecord(formData: FormData) {
  const { user, roles } = await getCurrentSessionProfile();

  if (!user) {
    return encodedRedirect("error", "/login", "請先登入。");
  }

  if (!roles.some((role) => ["system_admin", "project_manager", "subproject_owner", "executor"].includes(role))) {
    return encodedRedirect("error", "/expenses", "你目前沒有登錄支出的權限。");
  }

  const projectId = formData.get("projectId")?.toString() ?? "";
  const subprojectId = formData.get("subprojectId")?.toString() ?? "";
  const budgetItemId = formData.get("budgetItemId")?.toString() ?? "";
  const expenseDate = formData.get("expenseDate")?.toString() ?? "";
  const amount = Number(formData.get("amount")?.toString() ?? "0");
  const summary = formData.get("summary")?.toString().trim() ?? "";
  const rawNote = formData.get("rawNote")?.toString().trim() ?? "";
  const parsedResult = formData.get("parsedResult")?.toString() ?? "{}";
  const finalResult = formData.get("finalResult")?.toString() ?? "{}";

  if (!projectId || !subprojectId || !expenseDate || !rawNote) {
    return encodedRedirect("error", `/expenses?subprojectId=${subprojectId}`, "請確認支出資料完整。");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("expenses").insert({
    project_id: projectId,
    subproject_id: subprojectId,
    budget_item_id: budgetItemId || null,
    expense_date: expenseDate,
    amount,
    summary: summary || null,
    raw_note: rawNote,
    parsed_result_json: JSON.parse(parsedResult),
    final_result_json: JSON.parse(finalResult),
    created_by: user.id,
    updated_by: user.id
  });

  if (error) {
    return encodedRedirect("error", `/expenses?subprojectId=${subprojectId}`, `支出入帳失敗：${error.message}`);
  }

  revalidatePath("/expenses");
  return encodedRedirect("success", `/expenses?subprojectId=${subprojectId}`, "支出已成功入帳。");
}

export async function getExpenseFormData() {
  const { projects, budgetItems } = await getBudgetPageData();
  const expenses = await getExpenses();
  return { projects, budgetItems, expenses };
}

async function getExpenses() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expenses")
    .select(`
      id,
      project_id,
      subproject_id,
      budget_item_id,
      expense_date,
      amount,
      summary,
      raw_note,
      created_at
    `)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`讀取支出資料失敗：${error.message}`);
  }

  return data ?? [];
}
