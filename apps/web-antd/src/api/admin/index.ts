import type {
  AdminHelpPostDetail,
  AdminHelpPostListItem,
  AdminHelpPostQuery,
  AdminNotificationItem,
  AdminNotificationQuery,
  AdminOperationLogItem,
  AdminOperationLogQuery,
  AdminOverviewStats,
  AdminPageResponse,
  AdminPointLogItem,
  AdminPointLogQuery,
  AdminRole,
  AdminSession,
  AdminSkillDetail,
  AdminSkillListItem,
  AdminSkillQuery,
  GithubSkillImportApprovePayload,
  GithubSkillImportApproveResult,
  GithubSkillBatchDetail,
  GithubSkillBatchImportPayload,
  GithubSkillBatchImportResult,
  GithubSkillImportCreatePayload,
  GithubSkillImportCreateResult,
  GithubSkillImportListItem,
  GithubSkillParseResult,
  AdminTodoData,
  AdminTrendSeries,
  AdminUserDetail,
  AdminUserListItem,
  AdminUserQuery,
  CategoryAdminRole,
  LearningPath,
  OperationLogListResponse,
  OperationLogQuery,
  SkillSubmissionDetail,
  SkillSubmissionDraftCreatePayload,
  SkillSubmissionDraftPayload,
  SkillSubmissionDraftRecord,
  SkillSubmissionListItem,
  SkillSubmissionListResponse,
  SkillSubmissionMeta,
  SkillSubmissionQuery,
  SkillSubmissionSubmitPayload,
  SkillCategory,
  SkillCategoryListResponse,
  SkillCategoryPayload,
  SkillCategoryQuery,
  SkillCategoryStats,
  SkillTagListItem,
  SubmissionAdminRole,
  TutorialCategory,
  TutorialCategoryListResponse,
  TutorialCategoryPayload,
  TutorialCategoryQuery,
  TutorialCategorySortItem,
  TutorialCategoryStats,
  TutorialDetail,
  TutorialListQuery,
  TutorialListResponse,
  TutorialPayload,
  TutorialTagListItem,
} from "@/types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

type ApiResponse<T> = {
  code: number;
  message: string;
  data: T;
};

function toQueryString(query: Record<string, unknown>): string {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  return params.toString();
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const raw = await response.text();
  let json: Partial<ApiResponse<T>> & { detail?: string } = {};

  if (raw) {
    try {
      json = JSON.parse(raw) as Partial<ApiResponse<T>> & { detail?: string };
    } catch {
      if (!response.ok) {
        throw new Error(raw.trim() || `Request failed with status ${response.status}`);
      }
      throw new Error("Invalid JSON response");
    }
  }

  if (!response.ok || json.code !== 0 || json.data === undefined) {
    throw new Error(
      json.message ||
      json.detail ||
      raw.trim() ||
      `Request failed with status ${response.status}`,
    );
  }
  return json.data;
}

function categoryRoleHeaders(role?: CategoryAdminRole): HeadersInit | undefined {
  if (!role) {
    return undefined;
  }
  return {
    "X-Admin-Role": role,
  };
}

function adminRoleHeaders(role?: AdminRole): HeadersInit | undefined {
  if (!role) {
    return undefined;
  }
  return {
    "X-Admin-Role": role,
  };
}

function submissionRoleHeaders(role?: SubmissionAdminRole): HeadersInit | undefined {
  if (!role) {
    return undefined;
  }
  return {
    "X-Admin-Role": role,
  };
}

export function getAdminTutorials(query: TutorialListQuery): Promise<TutorialListResponse> {
  const qs = toQueryString(query);
  return request<TutorialListResponse>(`/api/admin/v1/tutorials${qs ? `?${qs}` : ""}`);
}

export function getAdminMe(role?: AdminRole): Promise<AdminSession> {
  return request<AdminSession>("/api/admin/v1/auth/me", {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminDashboardOverview(role?: AdminRole): Promise<AdminOverviewStats> {
  return request<AdminOverviewStats>("/api/admin/v1/dashboard/overview", {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminDashboardTrends(range: "7d" | "30d" = "7d", role?: AdminRole): Promise<AdminTrendSeries> {
  return request<AdminTrendSeries>(`/api/admin/v1/dashboard/trends?range=${range}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminDashboardTodos(role?: AdminRole): Promise<AdminTodoData> {
  return request<AdminTodoData>("/api/admin/v1/dashboard/todos", {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminSkills(query: AdminSkillQuery, role?: AdminRole): Promise<AdminPageResponse<AdminSkillListItem>> {
  const qs = toQueryString(query);
  return request<AdminPageResponse<AdminSkillListItem>>(`/api/admin/v1/skills${qs ? `?${qs}` : ""}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminSkillDetail(id: string, role?: AdminRole): Promise<AdminSkillDetail> {
  return request<AdminSkillDetail>(`/api/admin/v1/skills/${id}`, {
    headers: adminRoleHeaders(role),
  });
}

export function deleteAdminSkill(id: string, role?: AdminRole): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/api/admin/v1/skills/${id}`, {
    method: "DELETE",
    headers: adminRoleHeaders(role),
  });
}

export function parseGithubSkill(github_url: string, role?: AdminRole): Promise<GithubSkillParseResult> {
  return request<GithubSkillParseResult>("/api/admin/v1/github-skills/parse", {
    method: "POST",
    headers: adminRoleHeaders(role),
    body: JSON.stringify({ github_url }),
  });
}

export function createGithubSkillImport(
  payload: GithubSkillImportCreatePayload,
  role?: AdminRole,
): Promise<GithubSkillImportCreateResult> {
  return request<GithubSkillImportCreateResult>("/api/admin/v1/github-skills/imports", {
    method: "POST",
    headers: adminRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function getGithubSkillImports(
  query: { status?: string; page?: number; pageSize?: number },
  role?: AdminRole,
): Promise<AdminPageResponse<GithubSkillImportListItem>> {
  const qs = toQueryString(query);
  return request<AdminPageResponse<GithubSkillImportListItem>>(`/api/admin/v1/github-skills/imports${qs ? `?${qs}` : ""}`, {
    headers: adminRoleHeaders(role),
  });
}

export function approveGithubSkillImport(
  id: string,
  payload: GithubSkillImportApprovePayload,
  role?: AdminRole,
): Promise<GithubSkillImportApproveResult> {
  return request<GithubSkillImportApproveResult>(`/api/admin/v1/github-skills/imports/${id}/approve`, {
    method: "POST",
    headers: adminRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function rejectGithubSkillImport(id: string, reason: string, role?: AdminRole): Promise<null> {
  return request<null>(`/api/admin/v1/github-skills/imports/${id}/reject`, {
    method: "POST",
    headers: adminRoleHeaders(role),
    body: JSON.stringify({ reason }),
  });
}

export function batchImportGithubSkills(
  payload: GithubSkillBatchImportPayload,
  role?: AdminRole,
): Promise<GithubSkillBatchImportResult> {
  return request<GithubSkillBatchImportResult>("/api/admin/v1/github-skills/batch-import", {
    method: "POST",
    headers: adminRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function getGithubSkillBatchDetail(id: string, role?: AdminRole): Promise<GithubSkillBatchDetail> {
  return request<GithubSkillBatchDetail>(`/api/admin/v1/github-skills/batches/${id}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminUsers(query: AdminUserQuery, role?: AdminRole): Promise<AdminPageResponse<AdminUserListItem>> {
  const qs = toQueryString(query);
  return request<AdminPageResponse<AdminUserListItem>>(`/api/admin/v1/users${qs ? `?${qs}` : ""}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminUserDetail(id: string, role?: AdminRole): Promise<AdminUserDetail> {
  return request<AdminUserDetail>(`/api/admin/v1/users/${id}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminUserPointLogs(id: string, page = 1, pageSize = 20, role?: AdminRole): Promise<AdminPageResponse<AdminPointLogItem>> {
  return request<AdminPageResponse<AdminPointLogItem>>(`/api/admin/v1/users/${id}/points?page=${page}&pageSize=${pageSize}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminUserSubmissions(id: string, page = 1, pageSize = 20, role?: AdminRole): Promise<AdminPageResponse<SkillSubmissionListItem>> {
  return request<AdminPageResponse<SkillSubmissionListItem>>(`/api/admin/v1/users/${id}/skill-submissions?page=${page}&pageSize=${pageSize}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminPointLogs(query: AdminPointLogQuery, role?: AdminRole): Promise<AdminPageResponse<AdminPointLogItem>> {
  const qs = toQueryString(query);
  return request<AdminPageResponse<AdminPointLogItem>>(`/api/admin/v1/points/logs${qs ? `?${qs}` : ""}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminHelpPosts(query: AdminHelpPostQuery, role?: AdminRole): Promise<AdminPageResponse<AdminHelpPostListItem>> {
  const qs = toQueryString(query);
  return request<AdminPageResponse<AdminHelpPostListItem>>(`/api/admin/v1/help-posts${qs ? `?${qs}` : ""}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminHelpPostDetail(id: string, role?: AdminRole): Promise<AdminHelpPostDetail> {
  return request<AdminHelpPostDetail>(`/api/admin/v1/help-posts/${id}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminNotifications(query: AdminNotificationQuery, role?: AdminRole): Promise<AdminPageResponse<AdminNotificationItem>> {
  const qs = toQueryString(query);
  return request<AdminPageResponse<AdminNotificationItem>>(`/api/admin/v1/notifications${qs ? `?${qs}` : ""}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getAdminOperationLogs(query: AdminOperationLogQuery, role?: AdminRole): Promise<AdminPageResponse<AdminOperationLogItem>> {
  const qs = toQueryString(query);
  return request<AdminPageResponse<AdminOperationLogItem>>(`/api/admin/v1/operation-logs${qs ? `?${qs}` : ""}`, {
    headers: adminRoleHeaders(role),
  });
}

export function getSkillSubmissionMeta(): Promise<SkillSubmissionMeta> {
  return request<SkillSubmissionMeta>("/api/v1/skill-submissions/meta");
}

export function getSkillSubmissionList(query: SkillSubmissionQuery, role?: SubmissionAdminRole): Promise<SkillSubmissionListResponse> {
  const qs = toQueryString(query);
  return request<SkillSubmissionListResponse>(`/api/admin/v1/skill-submissions${qs ? `?${qs}` : ""}`, {
    headers: submissionRoleHeaders(role),
  });
}

export function getSkillSubmissionDetail(id: string, role?: SubmissionAdminRole): Promise<SkillSubmissionDetail> {
  return request<SkillSubmissionDetail>(`/api/admin/v1/skill-submissions/${id}`, {
    headers: submissionRoleHeaders(role),
  });
}

export function createAdminSkillSubmissionDraft(
  payload: SkillSubmissionDraftCreatePayload,
  role?: SubmissionAdminRole,
): Promise<SkillSubmissionDraftRecord> {
  return request<SkillSubmissionDraftRecord>("/api/admin/v1/skill-submissions/draft", {
    method: "POST",
    headers: submissionRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function updateAdminSkillSubmissionDraft(
  id: string,
  payload: SkillSubmissionDraftPayload,
  role?: SubmissionAdminRole,
): Promise<SkillSubmissionDraftRecord> {
  return request<SkillSubmissionDraftRecord>(`/api/admin/v1/skill-submissions/${id}`, {
    method: "PATCH",
    headers: submissionRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function submitAdminSkillSubmission(
  id: string,
  payload: SkillSubmissionSubmitPayload,
  role?: SubmissionAdminRole,
): Promise<SkillSubmissionDraftRecord> {
  return request<SkillSubmissionDraftRecord>(`/api/admin/v1/skill-submissions/${id}/submit`, {
    method: "POST",
    headers: submissionRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function approveSkillSubmission(id: string, payload: { reviewComment?: string; publishNow?: boolean; setFeatured?: boolean }, role?: SubmissionAdminRole): Promise<SkillSubmissionDetail> {
  return request<SkillSubmissionDetail>(`/api/admin/v1/skill-submissions/${id}/approve`, {
    method: "POST",
    headers: submissionRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function rejectSkillSubmission(id: string, payload: { reviewComment: string; reasonCode: string }, role?: SubmissionAdminRole): Promise<SkillSubmissionDetail> {
  return request<SkillSubmissionDetail>(`/api/admin/v1/skill-submissions/${id}/reject`, {
    method: "POST",
    headers: submissionRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function requestSkillSubmissionRevision(
  id: string,
  payload: { reviewComment: string; requiredFields: string[] },
  role?: SubmissionAdminRole,
): Promise<SkillSubmissionDetail> {
  return request<SkillSubmissionDetail>(`/api/admin/v1/skill-submissions/${id}/request-revision`, {
    method: "POST",
    headers: submissionRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function saveSkillReviewDraft(
  id: string,
  payload: { reviewComment?: string; requiredFields: string[] },
  role?: SubmissionAdminRole,
): Promise<SkillSubmissionDetail> {
  return request<SkillSubmissionDetail>(`/api/admin/v1/skill-submissions/${id}/review-draft`, {
    method: "POST",
    headers: submissionRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function getAdminTutorialDetail(id: string): Promise<TutorialDetail> {
  return request<TutorialDetail>(`/api/admin/v1/tutorials/${id}`);
}

export function createAdminTutorial(payload: TutorialPayload): Promise<TutorialDetail> {
  return request<TutorialDetail>("/api/admin/v1/tutorials", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminTutorial(id: string, payload: TutorialPayload): Promise<TutorialDetail> {
  return request<TutorialDetail>(`/api/admin/v1/tutorials/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function publishAdminTutorial(id: string): Promise<TutorialDetail> {
  return request<TutorialDetail>(`/api/admin/v1/tutorials/${id}/publish`, { method: "POST" });
}

export function offlineAdminTutorial(id: string): Promise<TutorialDetail> {
  return request<TutorialDetail>(`/api/admin/v1/tutorials/${id}/offline`, { method: "POST" });
}

export function deleteAdminTutorial(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/admin/v1/tutorials/${id}`, { method: "DELETE" });
}

export function getTutorialCategories(role?: CategoryAdminRole): Promise<TutorialCategory[]> {
  return request<TutorialCategoryListResponse>("/api/admin/v1/tutorial-categories?page=1&pageSize=100", {
    headers: categoryRoleHeaders(role),
  }).then((data) => data.list);
}

export function getTutorialCategoryList(query: TutorialCategoryQuery, role?: CategoryAdminRole): Promise<TutorialCategoryListResponse> {
  const qs = toQueryString(query);
  return request<TutorialCategoryListResponse>(`/api/admin/v1/tutorial-categories${qs ? `?${qs}` : ""}`, {
    headers: categoryRoleHeaders(role),
  });
}

export function getTutorialCategoryStats(role?: CategoryAdminRole): Promise<TutorialCategoryStats> {
  return request<TutorialCategoryStats>("/api/admin/v1/tutorial-categories/stats", {
    headers: categoryRoleHeaders(role),
  });
}

export function getTutorialCategoryDetail(id: string, role?: CategoryAdminRole): Promise<TutorialCategory> {
  return request<TutorialCategory>(`/api/admin/v1/tutorial-categories/${id}`, {
    headers: categoryRoleHeaders(role),
  });
}

export function createTutorialCategory(payload: TutorialCategoryPayload, role?: CategoryAdminRole): Promise<TutorialCategory> {
  return request<TutorialCategory>("/api/admin/v1/tutorial-categories", {
    method: "POST",
    headers: categoryRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function updateTutorialCategory(id: string, payload: TutorialCategoryPayload, role?: CategoryAdminRole): Promise<TutorialCategory> {
  return request<TutorialCategory>(`/api/admin/v1/tutorial-categories/${id}`, {
    method: "PATCH",
    headers: categoryRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function deleteTutorialCategory(id: string, role?: CategoryAdminRole): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/admin/v1/tutorial-categories/${id}`, {
    method: "DELETE",
    headers: categoryRoleHeaders(role),
  });
}

export function enableTutorialCategory(id: string, role?: CategoryAdminRole): Promise<TutorialCategory> {
  return request<TutorialCategory>(`/api/admin/v1/tutorial-categories/${id}/enable`, {
    method: "POST",
    headers: categoryRoleHeaders(role),
  });
}

export function disableTutorialCategory(id: string, role?: CategoryAdminRole): Promise<TutorialCategory> {
  return request<TutorialCategory>(`/api/admin/v1/tutorial-categories/${id}/disable`, {
    method: "POST",
    headers: categoryRoleHeaders(role),
  });
}

export function sortTutorialCategories(items: TutorialCategorySortItem[], role?: CategoryAdminRole): Promise<TutorialCategory[]> {
  return request<TutorialCategory[]>("/api/admin/v1/tutorial-categories/sort", {
    method: "POST",
    headers: categoryRoleHeaders(role),
    body: JSON.stringify({ items }),
  });
}

export function getTutorialTags(): Promise<TutorialTagListItem[]> {
  return request<TutorialTagListItem[]>("/api/admin/v1/tutorial-tags");
}

export function createTutorialTag(payload: Omit<TutorialTagListItem, "id" | "tutorialCount" | "createdAt" | "updatedAt">): Promise<TutorialTagListItem> {
  return request<TutorialTagListItem>("/api/admin/v1/tutorial-tags", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateTutorialTag(id: string, payload: Omit<TutorialTagListItem, "id" | "tutorialCount" | "createdAt" | "updatedAt">): Promise<TutorialTagListItem> {
  return request<TutorialTagListItem>(`/api/admin/v1/tutorial-tags/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteTutorialTag(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/admin/v1/tutorial-tags/${id}`, { method: "DELETE" });
}

export function getSkillCategories(role?: CategoryAdminRole): Promise<SkillCategory[]> {
  return request<SkillCategoryListResponse>("/api/admin/v1/skill-categories?page=1&pageSize=100", {
    headers: categoryRoleHeaders(role),
  }).then((data) => data.list);
}

export function getSkillCategoryList(query: SkillCategoryQuery, role?: CategoryAdminRole): Promise<SkillCategoryListResponse> {
  const qs = toQueryString(query);
  return request<SkillCategoryListResponse>(`/api/admin/v1/skill-categories${qs ? `?${qs}` : ""}`, {
    headers: categoryRoleHeaders(role),
  });
}

export function getSkillCategoryStats(role?: CategoryAdminRole): Promise<SkillCategoryStats> {
  return request<SkillCategoryStats>("/api/admin/v1/skill-categories/stats", {
    headers: categoryRoleHeaders(role),
  });
}

export function getSkillCategoryDetail(id: string, role?: CategoryAdminRole): Promise<SkillCategory> {
  return request<SkillCategory>(`/api/admin/v1/skill-categories/${id}`, {
    headers: categoryRoleHeaders(role),
  });
}

export function createSkillCategory(payload: SkillCategoryPayload, role?: CategoryAdminRole): Promise<SkillCategory> {
  return request<SkillCategory>("/api/admin/v1/skill-categories", {
    method: "POST",
    headers: categoryRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function updateSkillCategory(id: string, payload: SkillCategoryPayload, role?: CategoryAdminRole): Promise<SkillCategory> {
  return request<SkillCategory>(`/api/admin/v1/skill-categories/${id}`, {
    method: "PATCH",
    headers: categoryRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function deleteSkillCategory(id: string, role?: CategoryAdminRole): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/admin/v1/skill-categories/${id}`, {
    method: "DELETE",
    headers: categoryRoleHeaders(role),
  });
}

export function enableSkillCategory(id: string, role?: CategoryAdminRole): Promise<SkillCategory> {
  return request<SkillCategory>(`/api/admin/v1/skill-categories/${id}/enable`, {
    method: "POST",
    headers: categoryRoleHeaders(role),
  });
}

export function disableSkillCategory(id: string, role?: CategoryAdminRole): Promise<SkillCategory> {
  return request<SkillCategory>(`/api/admin/v1/skill-categories/${id}/disable`, {
    method: "POST",
    headers: categoryRoleHeaders(role),
  });
}

export function getSkillTags(type?: "scene" | "type", role?: CategoryAdminRole): Promise<SkillTagListItem[]> {
  const qs = toQueryString({ type });
  return request<SkillTagListItem[]>(`/api/admin/v1/skill-tags${qs ? `?${qs}` : ""}`, {
    headers: categoryRoleHeaders(role),
  });
}

export function createSkillTag(
  payload: Omit<SkillTagListItem, "id" | "skillCount" | "createdAt" | "updatedAt">,
  role?: CategoryAdminRole,
): Promise<SkillTagListItem> {
  return request<SkillTagListItem>("/api/admin/v1/skill-tags", {
    method: "POST",
    headers: categoryRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function updateSkillTag(
  id: string,
  payload: Omit<SkillTagListItem, "id" | "skillCount" | "createdAt" | "updatedAt">,
  role?: CategoryAdminRole,
): Promise<SkillTagListItem> {
  return request<SkillTagListItem>(`/api/admin/v1/skill-tags/${id}`, {
    method: "PATCH",
    headers: categoryRoleHeaders(role),
    body: JSON.stringify(payload),
  });
}

export function deleteSkillTag(id: string, role?: CategoryAdminRole): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/admin/v1/skill-tags/${id}`, {
    method: "DELETE",
    headers: categoryRoleHeaders(role),
  });
}

export function getLearningPaths(): Promise<LearningPath[]> {
  return request<LearningPath[]>("/api/admin/v1/learning-paths");
}

export function createLearningPath(payload: Omit<LearningPath, "id" | "tutorialCount" | "createdAt" | "updatedAt">): Promise<LearningPath> {
  return request<LearningPath>("/api/admin/v1/learning-paths", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateLearningPath(id: string, payload: Omit<LearningPath, "id" | "tutorialCount" | "createdAt" | "updatedAt">): Promise<LearningPath> {
  return request<LearningPath>(`/api/admin/v1/learning-paths/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteLearningPath(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/admin/v1/learning-paths/${id}`, { method: "DELETE" });
}

export function getTutorialOperationLogs(query: OperationLogQuery): Promise<OperationLogListResponse> {
  const qs = toQueryString(query);
  return request<OperationLogListResponse>(`/api/admin/v1/tutorial-operation-logs${qs ? `?${qs}` : ""}`);
}
