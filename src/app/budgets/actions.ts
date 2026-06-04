"use server";

import { revalidatePath } from "next/cache";

import { getCurrentSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { encodedRedirect } from "@/lib/utils";

export async function createBudgetItem(formData: FormData) {
  const { user, roles } = await getCurrentSessionProfile();

  if (!user) {
    return encodedRedirect("error", "/login", "請先登入。");
  }

  if (!roles.includes("system_admin")) {
    return encodedRedirect("error", "/budgets", "只有系統管理員可以新增科目。");
  }

  const subprojectId = formData.get("subprojectId")?.toString() ?? "";
  const code = formData.get("code")?.toString().trim() ?? "";
  const name = formData.get("name")?.toString().trim() ?? "";
  const amount = Number(formData.get("amount")?.toString() ?? "0");
  const purpose = formData.get("purpose")?.toString().trim() ?? "";
  const keywordText = formData.get("keywords")?.toString().trim() ?? "";

  if (!subprojectId || !name) {
    return encodedRedirect("error", "/budgets", "請選擇子計畫並填寫科目名稱。");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").insert({
    subproject_id: subprojectId,
    code: code || null,
    name,
    amount,
    purpose: purpose || null,
    keywords: splitKeywords(keywordText || `${name} ${purpose}`),
    created_by: user.id,
    updated_by: user.id
  });

  if (error) {
    return encodedRedirect("error", "/budgets", `新增科目失敗：${error.message}`);
  }

  revalidatePath("/budgets");
  return encodedRedirect("success", "/budgets", "科目新增成功。");
}

export async function importBudgetItems(formData: FormData) {
  const { user, roles } = await getCurrentSessionProfile();

  if (!user) {
    return encodedRedirect("error", "/login", "請先登入。");
  }

  if (!roles.includes("system_admin")) {
    return encodedRedirect("error", "/budgets", "只有系統管理員可以匯入科目。");
  }

  const subprojectId = formData.get("subprojectId")?.toString() ?? "";
  const importText = formData.get("importText")?.toString().trim() ?? "";

  if (!subprojectId || !importText) {
    return encodedRedirect("error", "/budgets", "請選擇子計畫並貼上匯入內容。");
  }

  const rows = parseBudgetImport(importText, user.id, subprojectId);
  if (!rows.length) {
    return encodedRedirect("error", "/budgets", "沒有可匯入的科目資料。");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").insert(rows);

  if (error) {
    return encodedRedirect("error", "/budgets", `匯入失敗：${error.message}`);
  }

  revalidatePath("/budgets");
  return encodedRedirect("success", "/budgets", `成功匯入 ${rows.length} 筆科目。`);
}

export async function updateBudgetItem(formData: FormData) {
  const { user, roles } = await getCurrentSessionProfile();

  if (!user) {
    return encodedRedirect("error", "/login", "請先登入。");
  }

  if (!roles.includes("system_admin")) {
    return encodedRedirect("error", "/budgets", "只有系統管理員可以編輯科目。");
  }

  const id = formData.get("id")?.toString() ?? "";
  const subprojectId = formData.get("subprojectId")?.toString() ?? "";
  const code = formData.get("code")?.toString().trim() ?? "";
  const name = formData.get("name")?.toString().trim() ?? "";
  const amount = Number(formData.get("amount")?.toString() ?? "0");
  const purpose = formData.get("purpose")?.toString().trim() ?? "";
  const keywordText = formData.get("keywords")?.toString().trim() ?? "";

  if (!id || !subprojectId || !name) {
    return encodedRedirect("error", `/budgets?subprojectId=${subprojectId}`, "請確認科目資料完整。");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("budget_items")
    .update({
      code: code || null,
      name,
      amount,
      purpose: purpose || null,
      keywords: splitKeywords(keywordText || `${name} ${purpose}`),
      updated_by: user.id
    })
    .eq("id", id);

  if (error) {
    return encodedRedirect("error", `/budgets?subprojectId=${subprojectId}`, `更新失敗：${error.message}`);
  }

  revalidatePath("/budgets");
  return encodedRedirect("success", `/budgets?subprojectId=${subprojectId}`, "科目更新成功。");
}

export async function deleteBudgetItem(formData: FormData) {
  const { roles } = await getCurrentSessionProfile();

  if (!roles.includes("system_admin")) {
    return encodedRedirect("error", "/budgets", "只有系統管理員可以刪除科目。");
  }

  const id = formData.get("id")?.toString() ?? "";
  const subprojectId = formData.get("subprojectId")?.toString() ?? "";

  if (!id) {
    return encodedRedirect("error", "/budgets", "找不到要刪除的科目。");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").delete().eq("id", id);

  if (error) {
    return encodedRedirect("error", `/budgets?subprojectId=${subprojectId}`, `刪除失敗：${error.message}`);
  }

  revalidatePath("/budgets");
  return encodedRedirect("success", `/budgets?subprojectId=${subprojectId}`, "科目刪除成功。");
}

function splitKeywords(text: string) {
  return text
    .split(/[,\u3001，\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseBudgetImport(importText: string, userId: string, subprojectId: string) {
  const lines = importText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) {
    return [];
  }

  return lines
    .map((line, index) => parseBudgetLine(line, index === 0, userId, subprojectId))
    .filter((row): row is NonNullable<ReturnType<typeof parseBudgetLine>> => row !== null);
}

function parseBudgetLine(
  line: string,
  isFirstLine: boolean,
  userId: string,
  subprojectId: string
) {
  const delimiter = line.includes("\t") ? "\t" : ",";
  const cells = line.split(delimiter).map((cell) => cell.trim());

  if (cells.length < 3) {
    return null;
  }

  if (isFirstLine && looksLikeHeader(cells)) {
    return null;
  }

  const [code, name, amountRaw, purpose = ""] = cells;
  const amount = Number(amountRaw.replace(/[^\d.-]/g, ""));

  if (!name || Number.isNaN(amount)) {
    return null;
  }

  return {
    subproject_id: subprojectId,
    code: code || null,
    name,
    amount,
    purpose: purpose || null,
    keywords: splitKeywords(`${name} ${purpose}`),
    created_by: userId,
    updated_by: userId
  };
}

function looksLikeHeader(cells: string[]) {
  return /編號|科目|名稱|額度|用途/.test(cells.join("|"));
}
