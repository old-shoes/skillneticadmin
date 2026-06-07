export type TutorialStatus = "draft" | "published" | "offline";
export type TutorialDifficulty = "beginner" | "intermediate" | "advanced";
export type SkillType = "prompt" | "workflow" | "tutorial" | "tool_config" | "agent";
export type CategoryAdminRole = "super_admin" | "content_admin" | "editor";
export type SubmissionAdminRole = "super_admin" | "content_admin" | "reviewer";

export type SkillSubmissionStatus = "draft" | "pending_review" | "approved" | "rejected" | "needs_revision" | "withdrawn";

export type SkillSubmissionCategory = {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  level?: number;
};

export type SkillSubmissionCategoryTree = SkillSubmissionCategory & {
  children: SkillSubmissionCategoryTree[];
};

export type SkillSubmissionUseCaseOption = {
  label: string;
  value: string;
};

export type SkillSubmissionModelOption = {
  label: string;
  value: string;
};

export type SkillSubmissionSubmitter = {
  id: string;
  nickname: string;
  avatarUrl?: string | null;
  level: string;
};

export type SkillSubmissionPromptVariable = {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  required: boolean;
  description: string;
  sortOrder: number;
};

export type SkillSubmissionExampleInput = {
  key: string;
  label: string;
  value: string;
};

export type SkillSubmissionExampleOutput = {
  title?: string;
  body?: string;
  tags?: string[];
  interactionGuide?: string;
  rawText?: string;
};

export type SkillSubmissionReviewLog = {
  id: string;
  action: string;
  operatorType: string;
  operatorName?: string | null;
  fromStatus?: string | null;
  toStatus?: string | null;
  comment?: string | null;
  reasonCode?: string | null;
  requiredFields: string[];
  createdAt: string;
};

export type SkillSubmissionRiskCheck = {
  id: string;
  checkType: string;
  status: "normal" | "warning" | "blocked" | "pending";
  resultMessage?: string | null;
  detail: Record<string, unknown>;
  checkedAt?: string | null;
  createdAt: string;
};

export type SkillSubmissionListItem = {
  id: string;
  title: string;
  summary: string;
  coverImage?: string | null;
  category?: SkillSubmissionCategory | null;
  tags: string[];
  submitter: SkillSubmissionSubmitter;
  source: string;
  status: SkillSubmissionStatus;
  qualityScore?: number | null;
  difficulty: TutorialDifficulty;
  submittedAt?: string | null;
  updatedAt: string;
};

export type SkillSubmissionStats = {
  total: number;
  pending: number;
  todaySubmitted: number;
  approved: number;
  rejected: number;
  needsRevision: number;
};

export type SkillSubmissionListResponse = {
  stats: SkillSubmissionStats;
  list: SkillSubmissionListItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type SkillSubmissionDetail = {
  id: string;
  title: string;
  slug?: string | null;
  summary: string;
  description: string;
  submissionType?: "manual" | "github";
  sourceType?: "official" | "user" | "github" | "user_github";
  githubUrl?: string | null;
  repoFullName?: string | null;
  sourceName?: string | null;
  originalAuthor?: string | null;
  license?: string | null;
  categoryId: string;
  categoryIds: string[];
  categoryName?: string | null;
  category?: SkillSubmissionCategory | null;
  tags: string[];
  skillType: SkillType;
  recommendedModels: string[];
  difficulty: TutorialDifficulty;
  estimatedTime: string;
  coverImage?: string | null;
  targetAudience: string[];
  useCases: string[];
  highlights: string[];
  promptRole: string;
  systemPrompt: string;
  promptVariables: SkillSubmissionPromptVariable[];
  outputFormats: string[];
  creativity: number;
  precision: number;
  outputLanguage: string;
  outputLength: string;
  exampleInputs: SkillSubmissionExampleInput[];
  exampleOutput: SkillSubmissionExampleOutput;
  usageGuide: string;
  faqs: Array<{ question: string; answer: string }>;
  submitNote?: string | null;
  status: SkillSubmissionStatus;
  qualityScore?: number | null;
  reviewComment?: string | null;
  reviewReasonCode?: string | null;
  source?: string;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  submitter: SkillSubmissionSubmitter;
  reviewLogs: SkillSubmissionReviewLog[];
  riskChecks: SkillSubmissionRiskCheck[];
};

export type SkillSubmissionQuery = {
  q?: string;
  status?: SkillSubmissionStatus;
  categoryId?: string;
  tag?: string;
  source?: string;
  submittedStart?: string;
  submittedEnd?: string;
  onlyPending?: boolean;
  page?: number;
  pageSize?: number;
};

export type SkillSubmissionMeta = {
  categories: SkillSubmissionCategory[];
  categoryTree: SkillSubmissionCategoryTree[];
  promptRoles: string[];
  useCaseOptions: SkillSubmissionUseCaseOption[];
  modelOptions: SkillSubmissionModelOption[];
  skillTypeOptions: Array<{ label: string; value: SkillType }>;
  outputFormats: Array<{ label: string; value: string }>;
  difficulties: Array<{ label: string; value: TutorialDifficulty }>;
  revisionFieldOptions: Array<{ label: string; value: string }>;
  rejectReasonOptions: Array<{ label: string; value: string }>;
};

export type SkillSubmissionDraftCreatePayload = {
  title: string;
  summary: string;
};

export type SkillSubmissionDraftPayload = {
  title?: string;
  slug?: string;
  summary?: string;
  description?: string;
  categoryId?: string;
  categoryIds?: string[];
  tags?: string[];
  skillType?: SkillType;
  recommendedModels?: string[];
  difficulty?: TutorialDifficulty;
  estimatedTime?: string;
  coverImage?: string;
  useCases?: string[];
  promptRole?: string;
  promptFileName?: string;
  systemPrompt?: string;
  outputFormats?: string[];
  creativity?: number;
  precision?: number;
  outputLanguage?: string;
  outputLength?: string;
  usageGuide?: string;
  submitNote?: string;
};

export type SkillSubmissionSubmitPayload = {
  submitNote?: string;
};

export type SkillSubmissionDraftRecord = {
  id: string;
  title: string;
  slug?: string | null;
  summary: string;
  description: string;
  categoryId: string;
  categoryIds: string[];
  categoryName?: string | null;
  tags: string[];
  skillType: SkillType;
  recommendedModels: string[];
  difficulty: TutorialDifficulty;
  estimatedTime: string;
  coverImage?: string | null;
  useCases: string[];
  promptRole: string;
  promptFileName?: string | null;
  systemPrompt: string;
  promptVariables: SkillSubmissionPromptVariable[];
  outputFormats: string[];
  creativity: number;
  precision: number;
  outputLanguage: string;
  outputLength: string;
  exampleInputs: SkillSubmissionExampleInput[];
  exampleOutput: SkillSubmissionExampleOutput;
  usageGuide: string;
  faqs: Array<{ question: string; answer: string }>;
  submitNote?: string | null;
  status: SkillSubmissionStatus;
  qualityScore?: number | null;
  reviewComment?: string | null;
  reviewReasonCode?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TutorialCategory = {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  description: string;
  group?: string | null;
  scene?: string | null;
  difficulty?: TutorialDifficulty | null;
  tutorialCount: number;
  skillCount: number;
  isHot: boolean;
  isEnabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type TutorialCategoryPayload = {
  name: string;
  slug: string;
  icon: string;
  color: string;
  description: string;
  group?: string | null;
  scene?: string | null;
  difficulty?: TutorialDifficulty | null;
  sortOrder: number;
  isHot: boolean;
  isEnabled: boolean;
};

export type TutorialCategoryQuery = {
  q?: string;
  status?: "enabled" | "disabled";
  page?: number;
  pageSize?: number;
};

export type TutorialCategoryListResponse = {
  list: TutorialCategory[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type TutorialCategoryStats = {
  totalCategories: number;
  enabledCategories: number;
  disabledCategories: number;
  totalTutorials: number;
};

export type TutorialCategorySortItem = {
  id: string;
  sortOrder: number;
};

export type TutorialTag = {
  id: string;
  name: string;
  slug: string;
};

export type TutorialTagListItem = TutorialTag & {
  tutorialCount: number;
  isHot: boolean;
  isEnabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type SkillCategory = {
  id: string;
  name: string;
  slug: string;
  nameEn?: string | null;
  parentId?: string | null;
  parentName?: string | null;
  level: number;
  icon: string;
  color: string;
  description: string;
  skillCount: number;
  isEnabled: boolean;
  isHot: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type SkillCategoryPayload = {
  name: string;
  slug: string;
  nameEn?: string | null;
  parentId?: string | null;
  icon: string;
  color: string;
  description: string;
  sortOrder: number;
  isHot: boolean;
  isEnabled: boolean;
};

export type SkillCategoryQuery = {
  q?: string;
  status?: "enabled" | "disabled";
  page?: number;
  pageSize?: number;
};

export type SkillCategoryListResponse = {
  list: SkillCategory[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type SkillCategoryStats = {
  totalCategories: number;
  enabledCategories: number;
  disabledCategories: number;
  rootCategories: number;
  childCategories: number;
};

export type SkillTagType = "scene" | "type";

export type SkillTagListItem = {
  id: string;
  name: string;
  slug: string;
  type: SkillTagType;
  skillCount: number;
  isEnabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type TutorialListItem = {
  id: string;
  title: string;
  slug: string;
  coverImage?: string | null;
  category?: TutorialCategory | null;
  tags: TutorialTag[];
  difficulty: TutorialDifficulty;
  readTimeMinutes: number;
  viewCount: number;
  favoriteCount: number;
  status: TutorialStatus;
  isFeatured: boolean;
  isBeginner: boolean;
  updatedAt: string;
  publishedAt?: string | null;
};

export type TutorialListResponse = {
  list: TutorialListItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type PromptBlock = {
  id?: string;
  title: string;
  description?: string | null;
  content: string;
  sortOrder: number;
};

export type TutorialDetail = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  contentMarkdown: string;
  coverImage?: string | null;
  coverIcon?: string | null;
  categoryId: string;
  tagIds: string[];
  difficulty: TutorialDifficulty;
  readTimeMinutes: number;
  learningPoints: string[];
  suitableFor: string[];
  promptBlocks: PromptBlock[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  status: TutorialStatus;
  isFeatured: boolean;
  isBeginner: boolean;
  publishedAt?: string | null;
  updatedAt: string;
};

export type TutorialPayload = {
  title: string;
  slug: string;
  summary: string;
  contentMarkdown: string;
  categoryId: string;
  tagIds: string[];
  difficulty: TutorialDifficulty;
  readTimeMinutes: number;
  coverImage?: string | null;
  coverIcon?: string | null;
  learningPoints: string[];
  suitableFor: string[];
  promptBlocks: PromptBlock[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  isFeatured: boolean;
  isBeginner: boolean;
  status: TutorialStatus;
};

export type TutorialListQuery = {
  q?: string;
  categoryId?: string;
  tagId?: string;
  status?: TutorialStatus;
  difficulty?: TutorialDifficulty;
  isFeatured?: boolean;
  publishedFrom?: string;
  publishedTo?: string;
  page?: number;
  pageSize?: number;
};

export type LearningPath = {
  id: string;
  title: string;
  slug: string;
  description: string;
  icon: string;
  tutorialCount: number;
  isEnabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type OperationLogItem = {
  id: string;
  operatorName?: string | null;
  module: string;
  action: string;
  targetId?: string | null;
  targetTitle?: string | null;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
  createdAt: string;
};

export type OperationLogQuery = {
  module?: string;
  action?: string;
  page?: number;
  pageSize?: number;
};

export type OperationLogListResponse = {
  list: OperationLogItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type AdminRole = "super_admin" | "content_admin" | "reviewer" | "operator" | "viewer";

export type AdminSession = {
  id: string;
  username: string;
  nickname: string;
  role: AdminRole;
  permissions: string[];
};

export type AdminOverviewStats = {
  todayRegisteredUsers: number;
  todaySkillSubmissions: number;
  pendingSkillSubmissions: number;
  publishedSkills: number;
  todayPageViews: number;
  todayFavorites: number;
  helpPostCount: number;
  pendingReportCount: number;
};

export type AdminTrendSeries = {
  dates: string[];
  registeredUsers: number[];
  skillSubmissions: number[];
  pageViews: number[];
  pointChanges: number[];
};

export type AdminTodoSubmission = {
  id: string;
  title: string;
  submitter_id: string;
  submitted_at?: string | null;
  status: string;
};

export type AdminTodoHelpPost = {
  id: string;
  title: string;
  user_id: string;
  status: string;
  created_at: string;
};

export type AdminTodoData = {
  pendingSubmissions: AdminTodoSubmission[];
  latestHelpPosts: AdminTodoHelpPost[];
};

export type AdminPageResponse<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};

export type AdminSkillListItem = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  cover_image?: string | null;
  status: string;
  view_count: number;
  favorite_count: number;
  is_featured: boolean;
  is_hot: boolean;
  published_at?: string | null;
  updated_at: string;
  category_name?: string | null;
};

export type AdminSkillDetail = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content?: string | null;
  cover_icon?: string | null;
  category_id?: string | null;
  difficulty: string;
  type: string;
  use_case?: string | null;
  search_keywords?: string | null;
  recommended_models: string[];
  favorite_count: number;
  view_count: number;
  is_featured: boolean;
  is_hot: boolean;
  status: string;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  category_name?: string | null;
};

export type AdminSkillQuery = {
  q?: string;
  categoryId?: string;
  status?: string;
  isFeatured?: boolean;
  isHot?: boolean;
  page?: number;
  pageSize?: number;
};

export type GithubSkillParsed = {
  title: string;
  summary: string;
  description: string;
  category?: string | null;
  skill_type?: string | null;
  difficulty?: "beginner" | "intermediate" | "advanced" | null;
  tags: string[];
};

export type GithubSkillParseResult = {
  repo_full_name: string;
  github_url: string;
  clone_url: string;
  default_branch?: string | null;
  repo_description?: string | null;
  stars_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  license?: string | null;
  skill_md_found: boolean;
  readme_found: boolean;
  parsed: GithubSkillParsed;
  warnings: string[];
};

export type GithubSkillImportListItem = {
  id: string;
  repo_full_name: string;
  github_url: string;
  import_status: string;
  parsed_title?: string | null;
  parsed_summary?: string | null;
  parsed_category?: string | null;
  parsed_skill_type?: string | null;
  parsed_difficulty?: string | null;
  parsed_tags: string[];
  parsed_license?: string | null;
  parsed_original_author?: string | null;
  duplicate_skill_id?: string | null;
  error_message?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  batch_id?: string | null;
};

export type GithubSkillImportCreatePayload = {
  github_url: string;
  title: string;
  summary: string;
  category?: string;
  skill_type?: string;
  difficulty?: "beginner" | "intermediate" | "advanced";
  tags?: string[];
};

export type GithubSkillImportCreateResult = {
  import_id: string;
  import_status: string;
};

export type GithubSkillBatchImportItemPayload = {
  github_url: string;
  category?: string;
  skill_type?: string;
  difficulty?: "beginner" | "intermediate" | "advanced";
  tags?: string[];
  note?: string;
};

export type GithubSkillBatchImportPayload = {
  mode: "parse_only" | "create_import" | "submit_review";
  submit_review?: boolean;
  auto_publish?: boolean;
  default_category?: string;
  default_skill_type?: string;
  default_difficulty?: "beginner" | "intermediate" | "advanced";
  items: GithubSkillBatchImportItemPayload[];
};

export type GithubSkillBatchImportResultItem = {
  github_url: string;
  repo_full_name?: string | null;
  status: string;
  import_id?: string | null;
  skill_id?: string | null;
  error_code?: string | null;
  message: string;
};

export type GithubSkillBatchImportResult = {
  batch_id: string;
  total: number;
  success_count: number;
  failed_count: number;
  duplicate_count: number;
  items: GithubSkillBatchImportResultItem[];
};

export type GithubSkillImportApprovePayload = {
  publish: boolean;
  is_featured: boolean;
};

export type GithubSkillImportApproveResult = {
  skill_id: string;
  status: string;
};

export type GithubSkillBatchDetail = {
  batch_id: string;
  mode: string;
  submit_review: boolean;
  auto_publish: boolean;
  default_category?: string | null;
  default_skill_type?: string | null;
  default_difficulty?: string | null;
  total_count: number;
  success_count: number;
  failed_count: number;
  duplicate_count: number;
  created_at?: string | null;
  items: GithubSkillImportListItem[];
};

export type AdminUserListItem = {
  id: string;
  email: string;
  nickname: string;
  avatar_url?: string | null;
  points: number;
  email_verified: boolean;
  github_connected: boolean;
  is_active: boolean;
  created_at: string;
  last_login_at?: string | null;
  submission_count: number;
  favorite_count: number;
  help_post_count: number;
};

export type AdminUserDetail = AdminUserListItem & {
  bio?: string | null;
  location?: string | null;
  level?: string;
  locale?: string;
  last_login_ip?: string | null;
  updated_at?: string;
};

export type AdminUserQuery = {
  q?: string;
  status?: "active" | "disabled";
  githubConnected?: boolean;
  minPoints?: number;
  maxPoints?: number;
  page?: number;
  pageSize?: number;
};

export type AdminPointLogItem = {
  id: string;
  user_id: string;
  event_type: string;
  points_change: number;
  points_before: number;
  points_after: number;
  related_type?: string | null;
  related_id?: string | null;
  description?: string | null;
  dedup_key?: string | null;
  created_at: string;
  user_email?: string | null;
  user_nickname?: string | null;
  user_avatar_url?: string | null;
};

export type AdminPointLogQuery = {
  q?: string;
  eventType?: string;
  page?: number;
  pageSize?: number;
};

export type AdminHelpPostListItem = {
  id: string;
  title: string;
  status: string;
  points_cost: number;
  reply_count: number;
  view_count: number;
  created_at: string;
  updated_at: string;
  user_id: string;
  user_nickname?: string | null;
  user_email?: string | null;
};

export type AdminHelpPostDetail = AdminHelpPostListItem & {
  content: string;
  deleted_at?: string | null;
};

export type AdminHelpPostQuery = {
  q?: string;
  status?: string;
  page?: number;
  pageSize?: number;
};

export type AdminNotificationItem = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  content?: string | null;
  related_type?: string | null;
  related_id?: string | null;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
  user_email?: string | null;
  user_nickname?: string | null;
};

export type AdminNotificationQuery = {
  q?: string;
  type?: string;
  isRead?: boolean;
  page?: number;
  pageSize?: number;
};

export type AdminOperationLogItem = {
  id: string;
  action: string;
  target_type?: string | null;
  target_id?: string | null;
  detail?: {
    targetTitle?: string | null;
    beforeData?: Record<string, unknown> | null;
    afterData?: Record<string, unknown> | null;
  } | null;
  ip?: string | null;
  user_agent?: string | null;
  created_at: string;
  admin_username?: string | null;
  admin_nickname?: string | null;
};

export type AdminOperationLogQuery = {
  action?: string;
  targetType?: string;
  page?: number;
  pageSize?: number;
};

export const difficultyOptions: Array<{ label: string; value: TutorialDifficulty }> = [
  { label: "初级", value: "beginner" },
  { label: "中级", value: "intermediate" },
  { label: "高级", value: "advanced" },
];

export const categoryGroupOptions = [
  { label: "职场办公", value: "office" },
  { label: "内容创作", value: "content" },
  { label: "数据分析", value: "data" },
  { label: "开发编程", value: "programming" },
  { label: "学习提升", value: "learning" },
  { label: "生活娱乐", value: "life" },
  { label: "AI 工具使用", value: "tools" },
  { label: "行业应用", value: "industry" },
  { label: "自动化", value: "automation" },
];

export const categorySceneOptions = [...categoryGroupOptions];

export const categoryStatusOptions = [
  { label: "全部状态", value: undefined },
  { label: "启用", value: "enabled" },
  { label: "禁用", value: "disabled" },
] as const;

export const skillTagTypeOptions: Array<{ label: string; value: SkillTagType }> = [
  { label: "场景", value: "scene" },
  { label: "类型", value: "type" },
];

export const statusOptions: Array<{ label: string; value: TutorialStatus }> = [
  { label: "草稿", value: "draft" },
  { label: "已发布", value: "published" },
  { label: "已下架", value: "offline" },
];

export const coverOptions = [
  "/icons/tutorials/cover-chatgpt-prompt.svg",
  "/icons/tutorials/cover-midjourney-guide.svg",
  "/icons/tutorials/cover-workflow-guide.svg",
  "/icons/tutorials/cover-excel-ai.svg",
  "/icons/tutorials/cover-xiaohongshu-writing.svg",
  "/icons/tutorials/cover-python-ai.svg",
];
