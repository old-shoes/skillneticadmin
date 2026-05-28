import type { AdminRole } from "@/types";

const ADMIN_ROLE_KEY = "skillnetic_admin_role";

const allowedRoles: AdminRole[] = ["super_admin", "content_admin", "reviewer", "operator", "viewer"];

export const adminRoleOptions: Array<{ label: string; value: AdminRole }> = [
  { label: "超级管理员", value: "super_admin" },
  { label: "内容管理员", value: "content_admin" },
  { label: "审核员", value: "reviewer" },
  { label: "运营人员", value: "operator" },
  { label: "观察员", value: "viewer" },
];

export function loadAdminRole(): AdminRole {
  if (typeof window === "undefined") {
    return "super_admin";
  }
  const stored = window.localStorage.getItem(ADMIN_ROLE_KEY);
  return allowedRoles.includes(stored as AdminRole) ? (stored as AdminRole) : "super_admin";
}

export function saveAdminRole(role: AdminRole) {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(ADMIN_ROLE_KEY, role);
}
