"use server";

import { revalidatePath } from "next/cache";

import { getCurrentSessionProfile } from "@/lib/auth";
import { appRoles, type AppRole } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { encodedRedirect } from "@/lib/utils";

export async function createProject(formData: FormData) {
  const { user, roles } = await getCurrentSessionProfile();

  if (!user) {
    return encodedRedirect("error", "/login", "請先登入。");
  }

  if (!roles.includes("system_admin")) {
    return encodedRedirect("error", "/projects", "只有系統管理員可以建立計畫。");
  }

  const name = formData.get("name")?.toString().trim() ?? "";
  const schoolYear = formData.get("schoolYear")?.toString().trim() ?? "";
  const ownerUnit = formData.get("ownerUnit")?.toString().trim() ?? "";
  const description = formData.get("description")?.toString().trim() ?? "";

  if (!name) {
    return encodedRedirect("error", "/projects", "請填寫計畫名稱。");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("projects").insert({
    name,
    school_year: schoolYear || null,
    owner_unit: ownerUnit || null,
    description: description || null,
    created_by: user.id
  });

  if (error) {
    return encodedRedirect("error", "/projects", `建立計畫失敗：${error.message}`);
  }

  revalidatePath("/projects");
  return encodedRedirect("success", "/projects", "計畫建立成功。");
}

export async function createSubproject(formData: FormData) {
  const { user, roles } = await getCurrentSessionProfile();

  if (!user) {
    return encodedRedirect("error", "/login", "請先登入。");
  }

  if (!roles.includes("system_admin")) {
    return encodedRedirect("error", "/projects", "只有系統管理員可以建立子計畫。");
  }

  const projectId = formData.get("projectId")?.toString() ?? "";
  const name = formData.get("name")?.toString().trim() ?? "";
  const description = formData.get("description")?.toString().trim() ?? "";

  if (!projectId || !name) {
    return encodedRedirect("error", "/projects", "請選擇計畫並填寫子計畫名稱。");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("subprojects").insert({
    project_id: projectId,
    name,
    description: description || null,
    created_by: user.id
  });

  if (error) {
    return encodedRedirect("error", "/projects", `建立子計畫失敗：${error.message}`);
  }

  revalidatePath("/projects");
  return encodedRedirect("success", "/projects", "子計畫建立成功。");
}

export async function assignMembership(formData: FormData) {
  const { user, roles } = await getCurrentSessionProfile();

  if (!user) {
    return encodedRedirect("error", "/login", "請先登入。");
  }

  if (!roles.includes("system_admin")) {
    return encodedRedirect("error", "/projects", "只有系統管理員可以指派角色。");
  }

  const userId = formData.get("userId")?.toString() ?? "";
  const role = formData.get("role")?.toString() as AppRole | "";
  const projectIdRaw = formData.get("projectId")?.toString() ?? "";
  const subprojectIdRaw = formData.get("subprojectId")?.toString() ?? "";

  if (!userId || !appRoles.includes(role as AppRole)) {
    return encodedRedirect("error", "/projects", "請選擇帳號與角色。");
  }

  const supabase = await createClient();

  let projectId: string | null = projectIdRaw || null;
  let subprojectId: string | null = subprojectIdRaw || null;

  if (role === "system_admin") {
    projectId = null;
    subprojectId = null;
  } else if (role === "project_manager") {
    if (!projectId) {
      return encodedRedirect("error", "/projects", "計畫管理者必須指定所屬計畫。");
    }

    subprojectId = null;
  } else if (role === "subproject_owner") {
    if (!subprojectId) {
      return encodedRedirect("error", "/projects", "子計畫負責人必須指定子計畫。");
    }
  } else if (!projectId && !subprojectId) {
    return encodedRedirect("error", "/projects", "請至少指定計畫或子計畫範圍。");
  }

  if (subprojectId) {
    const { data: subproject, error: subprojectError } = await supabase
      .from("subprojects")
      .select("id, project_id")
      .eq("id", subprojectId)
      .maybeSingle();

    if (subprojectError) {
      return encodedRedirect("error", "/projects", `讀取子計畫失敗：${subprojectError.message}`);
    }

    if (!subproject) {
      return encodedRedirect("error", "/projects", "找不到指定的子計畫。");
    }

    if (projectId && projectId !== subproject.project_id) {
      return encodedRedirect("error", "/projects", "所選子計畫與計畫不一致，請重新確認。");
    }

    projectId = subproject.project_id;
  }

  const { error } = await supabase.from("memberships").insert({
    user_id: userId,
    project_id: projectId,
    subproject_id: subprojectId,
    role,
    created_by: user.id
  });

  if (error) {
    return encodedRedirect("error", "/projects", `指派角色失敗：${error.message}`);
  }

  revalidatePath("/projects");
  return encodedRedirect("success", "/projects", "角色指派成功。");
}

export async function deleteMembership(formData: FormData) {
  const { roles } = await getCurrentSessionProfile();

  if (!roles.includes("system_admin")) {
    return encodedRedirect("error", "/projects", "只有系統管理員可以移除角色。");
  }

  const membershipId = formData.get("membershipId")?.toString() ?? "";

  if (!membershipId) {
    return encodedRedirect("error", "/projects", "找不到要移除的權限。");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("memberships").delete().eq("id", membershipId);

  if (error) {
    return encodedRedirect("error", "/projects", `移除角色失敗：${error.message}`);
  }

  revalidatePath("/projects");
  return encodedRedirect("success", "/projects", "角色已移除。");
}
