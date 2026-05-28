import type { CategoryAdminRole } from "@/types";

const CATEGORY_ROLE_KEY = "tutorial_category_admin_role";

const allowedRoles: CategoryAdminRole[] = ["super_admin", "content_admin", "editor"];

export const categoryRoleOptions: Array<{ label: string; value: CategoryAdminRole }> = [
  { label: "超级管理员", value: "super_admin" },
  { label: "内容管理员", value: "content_admin" },
  { label: "只读编辑", value: "editor" },
];

export function loadCategoryAdminRole(): CategoryAdminRole {
  if (typeof window === "undefined") {
    return "content_admin";
  }
  const stored = window.localStorage.getItem(CATEGORY_ROLE_KEY);
  return allowedRoles.includes(stored as CategoryAdminRole) ? (stored as CategoryAdminRole) : "content_admin";
}

export function saveCategoryAdminRole(role: CategoryAdminRole) {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(CATEGORY_ROLE_KEY, role);
}

export function canManageCategory(role: CategoryAdminRole) {
  return role === "super_admin" || role === "content_admin";
}
