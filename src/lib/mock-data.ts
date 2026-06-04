export type Role = "system_admin" | "project_manager" | "subproject_owner" | "executor" | "viewer";

export type BudgetItem = {
  id: string;
  code: string;
  name: string;
  amount: number;
  spent: number;
  purpose: string;
  status: "ok" | "watch" | "alert";
};

export type Subproject = {
  id: string;
  name: string;
  manager: string;
  budgetItems: BudgetItem[];
  expenseCount: number;
};

export type Project = {
  id: string;
  name: string;
  year: string;
  owner: string;
  members: number;
  subprojects: Subproject[];
};

export type ActivityLog = {
  id: string;
  user: string;
  action: string;
  project: string;
  subproject: string;
  createdAt: string;
};

export const currentUser = {
  name: "王小明",
  email: "planner@school.edu.tw",
  role: "system_admin" as Role
};

export const projects: Project[] = [
  {
    id: "p1",
    name: "114學年度 AI 推動計畫",
    year: "2026",
    owner: "教務處",
    members: 8,
    subprojects: [
      {
        id: "sp1",
        name: "教師研習子計畫",
        manager: "林主任",
        expenseCount: 18,
        budgetItems: [
          { id: "b1", code: "A-01", name: "膳費", amount: 15000, spent: 9720, purpose: "會議餐盒與工作坊餐食", status: "watch" },
          { id: "b2", code: "A-02", name: "講師鐘點費", amount: 24000, spent: 18000, purpose: "外聘講師授課與分享", status: "watch" },
          { id: "b3", code: "A-03", name: "印刷費", amount: 8000, spent: 4200, purpose: "教材與講義輸出", status: "ok" }
        ]
      },
      {
        id: "sp2",
        name: "學生課程子計畫",
        manager: "陳組長",
        expenseCount: 11,
        budgetItems: [
          { id: "b4", code: "B-01", name: "材料費", amount: 12000, spent: 11300, purpose: "課程實作耗材", status: "watch" },
          { id: "b5", code: "B-02", name: "設備維護費", amount: 10000, spent: 11850, purpose: "設備更新與零件", status: "alert" }
        ]
      }
    ]
  },
  {
    id: "p2",
    name: "數位教學精進計畫",
    year: "2026",
    owner: "資訊組",
    members: 5,
    subprojects: [
      {
        id: "sp3",
        name: "平台建置子計畫",
        manager: "黃老師",
        expenseCount: 9,
        budgetItems: [
          { id: "b6", code: "C-01", name: "軟體服務費", amount: 30000, spent: 12000, purpose: "雲端平台租用", status: "ok" },
          { id: "b7", code: "C-02", name: "研習教材費", amount: 10000, spent: 3000, purpose: "教材設計與輸出", status: "ok" }
        ]
      }
    ]
  }
];

export const activityLogs: ActivityLog[] = [
  {
    id: "a1",
    user: "林主任",
    action: "確認一筆支出入帳，科目為膳費",
    project: "114學年度 AI 推動計畫",
    subproject: "教師研習子計畫",
    createdAt: "2026-06-04 09:20"
  },
  {
    id: "a2",
    user: "陳組長",
    action: "重新解析支出敘述並改列設備維護費",
    project: "114學年度 AI 推動計畫",
    subproject: "學生課程子計畫",
    createdAt: "2026-06-04 08:55"
  },
  {
    id: "a3",
    user: "王小明",
    action: "批次匯入教師研習子計畫概算表",
    project: "114學年度 AI 推動計畫",
    subproject: "教師研習子計畫",
    createdAt: "2026-06-03 15:40"
  }
];

export function getProjectSummary(projectList: Project[]) {
  const subprojects = projectList.flatMap((project) => project.subprojects);
  const budgetItems = subprojects.flatMap((subproject) => subproject.budgetItems);
  const totalBudget = budgetItems.reduce((sum, item) => sum + item.amount, 0);
  const totalSpent = budgetItems.reduce((sum, item) => sum + item.spent, 0);

  return {
    projectCount: projectList.length,
    subprojectCount: subprojects.length,
    budgetItemCount: budgetItems.length,
    totalBudget,
    totalSpent,
    utilization: totalBudget === 0 ? 0 : (totalSpent / totalBudget) * 100
  };
}
