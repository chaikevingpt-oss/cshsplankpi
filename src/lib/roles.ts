export type AppRole =
  | "system_admin"
  | "project_manager"
  | "subproject_owner"
  | "executor"
  | "viewer";

export const appRoles: AppRole[] = [
  "system_admin",
  "project_manager",
  "subproject_owner",
  "executor",
  "viewer"
];

export const roleLabelMap: Record<AppRole, string> = {
  system_admin: "系統管理員",
  project_manager: "計畫管理者",
  subproject_owner: "子計畫負責人",
  executor: "執行人員",
  viewer: "檢視者"
};

export function getRoleLabel(role: AppRole | null) {
  if (!role) {
    return "尚未指派角色";
  }

  return roleLabelMap[role] ?? role;
}
