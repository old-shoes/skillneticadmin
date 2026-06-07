<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { marked } from "marked";
import { message } from "ant-design-vue";
import { useRoute, useRouter } from "vue-router";
import {
  approveSkillSubmission,
  getSkillSubmissionDetail,
  getSkillSubmissionList,
  getSkillSubmissionMeta,
  rejectSkillSubmission,
} from "@/api";
import type {
  SkillSubmissionDetail,
  SkillSubmissionListItem,
  SkillSubmissionMeta,
  SkillSubmissionCategoryTree,
  SkillSubmissionStatus,
  SubmissionAdminRole,
} from "@/types";

const route = useRoute();
const router = useRouter();

const roleOptions: Array<{ label: string; value: SubmissionAdminRole }> = [
  { label: "内容管理员", value: "content_admin" },
  { label: "审核员", value: "reviewer" },
  { label: "超级管理员", value: "super_admin" },
];

const currentRole = ref<SubmissionAdminRole>("content_admin");
const loading = ref(false);
const detailLoading = ref(false);
const actionLoading = ref(false);
const list = ref<SkillSubmissionListItem[]>([]);
const selectedId = ref<string>("");
const detail = ref<SkillSubmissionDetail | null>(null);
const previewOpen = ref(false);
const previewLoading = ref(false);
const previewDetail = ref<SkillSubmissionDetail | null>(null);
const meta = ref<SkillSubmissionMeta | null>(null);

const stats = ref({
  total: 0,
  pending: 0,
  todaySubmitted: 0,
  approved: 0,
  rejected: 0,
  needsRevision: 0,
});

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
});

const filters = reactive<{
  q: string;
  status?: SkillSubmissionStatus;
  categoryId?: string;
  tag: string;
  source?: string;
  submittedStart?: string;
  submittedEnd?: string;
}>({
  q: "",
  status: undefined,
  categoryId: undefined,
  tag: "",
  source: undefined,
  submittedStart: undefined,
  submittedEnd: undefined,
});

const canApprove = computed(() => currentRole.value === "content_admin" || currentRole.value === "super_admin");
const statusTabs = computed(() => [
  { label: "全部", value: undefined, count: stats.value.total },
  { label: "待审核", value: "pending_review" as SkillSubmissionStatus, count: stats.value.pending },
  { label: "需修改", value: "needs_revision" as SkillSubmissionStatus, count: stats.value.needsRevision },
  { label: "已通过", value: "approved" as SkillSubmissionStatus, count: stats.value.approved },
  { label: "已拒绝", value: "rejected" as SkillSubmissionStatus, count: stats.value.rejected },
]);
const categoryFilterOptions = computed(() =>
  (meta.value?.categoryTree || []).map((parent: SkillSubmissionCategoryTree) => ({
    label: parent.name,
    value: parent.id,
    options: (parent.children || []).map((child) => ({
      label: child.name,
      value: child.id,
    })),
  })),
);
const categoryLabelMap = computed(() => {
  const entries: Array<[string, string]> = [];
  for (const parent of meta.value?.categoryTree || []) {
    entries.push([parent.id, parent.name]);
    for (const child of parent.children || []) {
      entries.push([child.id, `${parent.name} / ${child.name}`]);
    }
  }
  for (const category of meta.value?.categories || []) {
    if (!entries.some(([id]) => id === category.id)) {
      entries.push([category.id, category.name]);
    }
  }
  return new Map(entries);
});
const selectedParamId = computed(() => {
  const value = route.query.selected;
  return typeof value === "string" ? value : "";
});

function statusColor(status: SkillSubmissionStatus) {
  if (status === "approved") return "green";
  if (status === "rejected") return "red";
  if (status === "needs_revision") return "purple";
  if (status === "pending_review") return "orange";
  return "default";
}

function statusLabel(status: SkillSubmissionStatus) {
  if (status === "approved") return "已通过";
  if (status === "rejected") return "已拒绝";
  if (status === "needs_revision") return "需修改";
  if (status === "pending_review") return "待审核";
  if (status === "withdrawn") return "已撤回";
  return "草稿";
}

function sourceLabel(source?: string) {
  if (source === "admin_proxy") return "管理员代提交";
  if (source === "official_entry") return "官方录入";
  return "用户投稿";
}

function difficultyLabel(value?: string) {
  if (value === "beginner") return "新手";
  if (value === "intermediate") return "进阶";
  if (value === "advanced") return "专业";
  return value || "-";
}

function useCaseLabel(value: string) {
  const match = meta.value?.useCaseOptions.find((item) => item.value === value);
  return match?.label || value;
}

function getSubmissionCategoryLabels(value?: Pick<SkillSubmissionDetail, "category" | "categoryIds" | "categoryName"> | null) {
  if (!value) {
    return [];
  }
  const labels = value.categoryIds
    .map((id) => categoryLabelMap.value.get(id) || "")
    .filter(Boolean);
  if (labels.length > 0) {
    return [...new Set(labels)];
  }
  const fallback = value.category?.name || value.categoryName;
  return fallback ? [fallback] : [];
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleString("zh-CN");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function toMarkdownHtml(value?: null | string) {
  const content = (value || "").trim();
  if (!content) {
    return "";
  }
  try {
    return marked.parse(content, {
      breaks: true,
      gfm: true,
    }) as string;
  } catch {
    return `<p>${escapeHtml(content).replaceAll("\n", "<br />")}</p>`;
  }
}

function closePreviewModal() {
  previewOpen.value = false;
}

async function openPreview(id: string) {
  previewOpen.value = true;
  if (previewDetail.value?.id === id) {
    return;
  }
  if (detail.value?.id === id) {
    previewDetail.value = detail.value;
    return;
  }
  previewLoading.value = true;
  try {
    previewDetail.value = await getSkillSubmissionDetail(id, currentRole.value);
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载预览详情失败");
    previewOpen.value = false;
  } finally {
    previewLoading.value = false;
  }
}

async function copyPrompt(value?: string) {
  const prompt = value || detail.value?.systemPrompt;
  if (!prompt) {
    return;
  }
  try {
    await navigator.clipboard.writeText(prompt);
    message.success("Prompt 已复制");
  } catch (error) {
    message.error(error instanceof Error ? error.message : "复制 Prompt 失败");
  }
}

async function copySubmissionLink(item: SkillSubmissionListItem) {
  try {
    await navigator.clipboard.writeText(`/admin/skill-submissions?selected=${item.id}`);
    message.success("提交链接已复制");
  } catch (error) {
    message.error(error instanceof Error ? error.message : "复制链接失败");
  }
}

function viewSubmitter(item: SkillSubmissionListItem) {
  message.info(`当前未接入用户详情页，用户 ID：${item.submitter.id}`);
}

function markAsPriority(item: SkillSubmissionListItem) {
  message.info(`优先处理标记待接入，当前提交：${item.title}`);
}

function resetFilters() {
  filters.q = "";
  filters.status = undefined;
  filters.categoryId = undefined;
  filters.tag = "";
  filters.source = undefined;
  filters.submittedStart = undefined;
  filters.submittedEnd = undefined;
  pagination.page = 1;
  void loadList();
}

async function loadMeta() {
  try {
    meta.value = await getSkillSubmissionMeta();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载提交 Skill 元数据失败");
  }
}

async function loadList() {
  loading.value = true;
  try {
    const response = await getSkillSubmissionList(
      {
        q: filters.q || undefined,
        status: filters.status,
        categoryId: filters.categoryId,
        tag: filters.tag || undefined,
        source: filters.source,
        submittedStart: filters.submittedStart,
        submittedEnd: filters.submittedEnd,
        page: pagination.page,
        pageSize: pagination.pageSize,
      },
      currentRole.value,
    );
    list.value = response.list;
    stats.value = response.stats;
    pagination.total = response.pagination.total;

    const targetId = selectedParamId.value || selectedId.value;

    if (targetId && response.list.some((item) => item.id === targetId)) {
      selectedId.value = targetId;
    } else if (response.list[0]) {
      selectedId.value = response.list[0].id;
    } else {
      selectedId.value = "";
      detail.value = null;
    }
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载提交列表失败");
  } finally {
    loading.value = false;
  }
}

async function loadDetail(id: string) {
  detailLoading.value = true;
  try {
    detail.value = await getSkillSubmissionDetail(id, currentRole.value);
    selectedId.value = id;
    router.replace({ query: { ...route.query, selected: id } });
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载提交详情失败");
  } finally {
    detailLoading.value = false;
  }
}

async function quickApprove(item: SkillSubmissionListItem) {
  await loadDetail(item.id);
  if (!canApprove.value) {
    message.warning("当前角色没有通过权限");
    return;
  }
  actionLoading.value = true;
  try {
    if (!window.confirm("确认通过并发布该 Skill？")) {
      return;
    }
    detail.value = await approveSkillSubmission(
      item.id,
      {
        reviewComment: detail.value?.reviewComment || undefined,
        publishNow: true,
      },
      currentRole.value,
    );
    message.success("已审核通过");
    await loadList();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "通过审核失败");
  } finally {
    actionLoading.value = false;
  }
}

async function quickReject(item: SkillSubmissionListItem) {
  await loadDetail(item.id);
  if (!canApprove.value) {
    message.warning("当前角色没有驳回权限");
    return;
  }
  const input = window.prompt("请输入拒绝原因", detail.value?.reviewComment || "");
  if (input === null) {
    return;
  }
  const reviewComment = input.trim();
  if (!reviewComment) {
    message.warning("请填写拒绝原因");
    return;
  }
  actionLoading.value = true;
  try {
    if (!window.confirm("确认拒绝这条提交？")) {
      return;
    }
    detail.value = await rejectSkillSubmission(
      item.id,
      {
        reviewComment,
        reasonCode: "low_quality",
      },
      currentRole.value,
    );
    message.success("已拒绝提交");
    await loadList();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "拒绝提交失败");
  } finally {
    actionLoading.value = false;
  }
}

onMounted(async () => {
  await loadMeta();
  await loadList();
});

watch(
  () => route.query.selected,
  async (value) => {
    if (typeof value !== "string" || !value || value === selectedId.value) {
      return;
    }
    if (list.value.some((item) => item.id === value)) {
      await loadDetail(value);
    }
  },
);

watch(detail, (value) => {
  if (previewOpen.value && value?.id && value.id === previewDetail.value?.id) {
    previewDetail.value = value;
  }
});
</script>

<template>
  <div class="review-page">
    <div class="page-card page-section">
      <div class="page-breadcrumb">Skill 管理 / 用户提交审核</div>
      <div class="page-head">
        <div>
          <div class="page-title">用户提交 Skill 审核</div>
          <div class="page-desc">集中查看用户提交内容，完成预览、审核、驳回和打回修改。</div>
        </div>
        <a-select v-model:value="currentRole" :options="roleOptions" style="width: 180px" @change="loadList" />
      </div>

      <div class="review-stats">
        <div class="stat-card">
          <div class="stat-label">待审核</div>
          <div class="stat-value">{{ stats.pending }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">今日提交</div>
          <div class="stat-value">{{ stats.todaySubmitted }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">已通过</div>
          <div class="stat-value">{{ stats.approved }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">已拒绝</div>
          <div class="stat-value">{{ stats.rejected }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">需修改</div>
          <div class="stat-value">{{ stats.needsRevision }}</div>
        </div>
      </div>

      <div class="filters-grid review-filter-grid">
        <a-input v-model:value="filters.q" placeholder="搜索 Skill 名称 / 作者 / 简介" allow-clear />
        <a-select v-model:value="filters.status" allow-clear placeholder="全部状态">
          <a-select-option value="pending_review">待审核</a-select-option>
          <a-select-option value="approved">已通过</a-select-option>
          <a-select-option value="rejected">已拒绝</a-select-option>
          <a-select-option value="needs_revision">需修改</a-select-option>
        </a-select>
        <a-select
          v-model:value="filters.categoryId"
          allow-clear
          placeholder="全部分类"
          :options="categoryFilterOptions"
          show-search
          option-filter-prop="label"
        />
        <a-input v-model:value="filters.tag" placeholder="标签" allow-clear />
        <a-select v-model:value="filters.source" allow-clear placeholder="全部来源">
          <a-select-option value="user_submission">用户投稿</a-select-option>
          <a-select-option value="official_entry">官方录入</a-select-option>
          <a-select-option value="admin_proxy">管理员代提交</a-select-option>
        </a-select>
        <a-date-picker v-model:value="filters.submittedStart" value-format="YYYY-MM-DD" placeholder="提交时间开始" />
        <a-date-picker v-model:value="filters.submittedEnd" value-format="YYYY-MM-DD" placeholder="提交时间结束" />
        <div class="filter-actions">
          <a-button type="primary" @click="loadList">搜索</a-button>
          <a-button @click="resetFilters">重置</a-button>
        </div>
      </div>

      <div class="review-tabs">
        <button
          v-for="tab in statusTabs"
          :key="tab.label"
          type="button"
          class="review-tab"
          :class="{ active: filters.status === tab.value || (!filters.status && !tab.value) }"
          @click="filters.status = tab.value; pagination.page = 1; loadList()"
        >
          {{ tab.label }} {{ tab.count }}
        </button>
      </div>
    </div>

    <div class="review-layout">
      <div class="page-card page-section review-list-card">
        <a-table
          :loading="loading"
          :data-source="list"
          :pagination="false"
          row-key="id"
          :row-class-name="(record: SkillSubmissionListItem) => record.id === selectedId ? 'review-row-active' : ''"
          :custom-row="(record: SkillSubmissionListItem) => ({ onClick: () => loadDetail(record.id) })"
        >
          <a-table-column title="Skill 信息" key="title" :width="280">
            <template #default="{ record }">
              <div class="skill-table-main" @click.stop="openPreview(record.id)">
                <div class="skill-table-title">{{ record.title }}</div>
                <div class="skill-table-subline">
                  {{ record.summary || "-" }}
                </div>
              </div>
            </template>
          </a-table-column>
          <a-table-column title="分类" key="category" :width="120">
            <template #default="{ record }">
              {{ record.category?.name || "-" }}
            </template>
          </a-table-column>
          <a-table-column title="提交用户" key="submitter" :width="220">
            <template #default="{ record }">
              <div>{{ record.submitter.nickname || "-" }}</div>
              <div class="skill-table-subline">{{ record.submitter.level || "-" }}</div>
            </template>
          </a-table-column>
          <a-table-column title="来源" key="source" :width="120">
            <template #default="{ record }">
              {{ sourceLabel(record.source) }}
            </template>
          </a-table-column>
          <a-table-column title="标签" key="tags" :width="220">
            <template #default="{ record }">
              <div class="skill-table-subline skill-table-tags-text">
                {{ record.tags.length ? record.tags.slice(0, 3).join(" / ") : "-" }}
              </div>
            </template>
          </a-table-column>
          <a-table-column title="状态" key="status" :width="110">
            <template #default="{ record }">
              <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="质量分" key="qualityScore" :width="96">
            <template #default="{ record }">
              {{ record.qualityScore ?? "-" }}
            </template>
          </a-table-column>
          <a-table-column title="提交时间" key="submittedAt" :width="180">
            <template #default="{ record }">
              {{ formatDateTime(record.submittedAt) }}
            </template>
          </a-table-column>
          <a-table-column title="操作" :width="240">
            <template #default="{ record }">
              <a-space wrap>
                <a-button type="link" @click.stop="openPreview(record.id)">预览</a-button>
                <a-button type="link" :disabled="!canApprove || record.status !== 'pending_review'" @click.stop="quickApprove(record)">通过</a-button>
                <a-button type="link" danger :disabled="!canApprove || record.status !== 'pending_review'" @click.stop="quickReject(record)">拒绝</a-button>
                <a-dropdown>
                  <a-button type="link">更多</a-button>
                  <template #overlay>
                    <a-menu>
                      <a-menu-item @click="loadDetail(record.id)">查看提交详情</a-menu-item>
                      <a-menu-item @click="viewSubmitter(record)">查看用户</a-menu-item>
                      <a-menu-item @click="copySubmissionLink(record)">复制链接</a-menu-item>
                      <a-menu-item @click="markAsPriority(record)">标记优先处理</a-menu-item>
                    </a-menu>
                  </template>
                </a-dropdown>
              </a-space>
            </template>
          </a-table-column>
        </a-table>

        <div class="table-footer">
          <div class="page-desc">共 {{ pagination.total }} 条提交</div>
          <a-pagination
            :current="pagination.page"
            :page-size="pagination.pageSize"
            :total="pagination.total"
            show-size-changer
            @change="(page:number, pageSize:number) => { pagination.page = page; pagination.pageSize = pageSize; loadList(); }"
          />
        </div>
      </div>
    </div>

    <a-modal
      :open="previewOpen"
      :footer="null"
      :width="1100"
      destroy-on-close
      title="Skill 提交预览"
      @cancel="closePreviewModal"
    >
      <div v-if="previewLoading" class="review-empty modal-empty">正在加载预览内容...</div>
      <div v-else-if="!previewDetail" class="review-empty modal-empty">暂无可预览内容</div>
      <div v-else class="preview-modal-body">
        <div class="preview-card preview-modal-hero">
          <img v-if="previewDetail.coverImage" :src="previewDetail.coverImage" :alt="previewDetail.title" class="preview-cover" />
          <div class="preview-content">
            <div class="preview-category-group">
              <span v-for="item in getSubmissionCategoryLabels(previewDetail)" :key="item" class="preview-category">
                {{ item }}
              </span>
              <span v-if="!getSubmissionCategoryLabels(previewDetail).length" class="preview-category">未分类</span>
            </div>
            <div class="preview-title">{{ previewDetail.title }}</div>
            <div class="preview-summary">{{ previewDetail.summary }}</div>
            <div class="preview-meta-grid">
              <span>提交用户：{{ previewDetail.submitter.nickname }}</span>
              <span>来源：{{ sourceLabel(previewDetail.source) }}</span>
              <span>难度：{{ difficultyLabel(previewDetail.difficulty) }}</span>
              <span>预计时长：{{ previewDetail.estimatedTime || "-" }}</span>
              <span>提交时间：{{ formatDateTime(previewDetail.submittedAt) }}</span>
              <span>更新时间：{{ formatDateTime(previewDetail.updatedAt) }}</span>
            </div>
            <div v-if="previewDetail.githubUrl" class="preview-repo-link">
              <span class="preview-repo-label">GitHub 仓库：</span>
              <a :href="previewDetail.githubUrl" target="_blank" rel="noreferrer">{{ previewDetail.githubUrl }}</a>
            </div>
            <div class="preview-badges">
              <span v-for="item in previewDetail.tags || []" :key="item" class="preview-tag">{{ item }}</span>
            </div>
          </div>
        </div>

        <div class="modal-section-grid">
          <div class="detail-section">
            <div class="detail-section-title">详细介绍</div>
            <div v-if="previewDetail.description" class="detail-markdown" v-html="toMarkdownHtml(previewDetail.description)" />
            <div v-else class="detail-muted">暂无详细介绍</div>
          </div>

          <div class="detail-section">
            <div class="detail-section-title">使用说明</div>
            <div v-if="previewDetail.usageGuide" class="detail-markdown" v-html="toMarkdownHtml(previewDetail.usageGuide)" />
            <div v-else class="detail-muted">暂无使用说明</div>
          </div>
        </div>

        <div class="detail-section">
          <div class="detail-section-title">内容信息</div>
          <div class="content-info-grid">
            <div class="info-card">
              <div class="info-card-label">分类</div>
              <div class="info-card-value">
                {{ getSubmissionCategoryLabels(previewDetail).length ? getSubmissionCategoryLabels(previewDetail).join(" / ") : "未分类" }}
              </div>
            </div>
            <div class="info-card">
              <div class="info-card-label">适用场景</div>
              <div class="info-card-value">{{ previewDetail.useCases?.length ? previewDetail.useCases.map((item) => useCaseLabel(item)).join(" / ") : "-" }}</div>
            </div>
            <div class="info-card">
              <div class="info-card-label">输出格式</div>
              <div class="info-card-value">{{ previewDetail.outputFormats?.length ? previewDetail.outputFormats.join(" / ") : "-" }}</div>
            </div>
            <div class="info-card">
              <div class="info-card-label">语言 / 长度</div>
              <div class="info-card-value">{{ previewDetail.outputLanguage || "-" }} / {{ previewDetail.outputLength || "-" }}</div>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <div class="detail-section-title">Prompt 模板</div>
          <div class="prompt-card">
            <div class="prompt-head">
              <span>{{ previewDetail.promptRole || "Prompt 模板" }}</span>
              <a-button size="small" @click="copyPrompt(previewDetail.systemPrompt)">复制</a-button>
            </div>
            <pre class="prompt-block">{{ previewDetail.systemPrompt || "-" }}</pre>
          </div>
        </div>

        <div
          v-if="previewDetail.exampleInputs?.length || previewDetail.exampleOutput?.rawText || previewDetail.exampleOutput?.body || previewDetail.exampleOutput?.title"
          class="detail-section"
        >
          <div class="detail-section-title">示例内容</div>
          <div class="example-grid">
            <div v-for="item in previewDetail.exampleInputs || []" :key="item.key" class="example-card">
              <div class="info-card-label">{{ item.label || item.key }}</div>
              <div class="example-value multiline">{{ item.value || "-" }}</div>
            </div>
            <div v-if="previewDetail.exampleOutput?.title" class="example-card">
              <div class="info-card-label">示例标题</div>
              <div class="example-value">{{ previewDetail.exampleOutput.title }}</div>
            </div>
            <div v-if="previewDetail.exampleOutput?.body" class="example-card">
              <div class="info-card-label">示例正文</div>
              <div class="detail-markdown" v-html="toMarkdownHtml(previewDetail.exampleOutput.body)" />
            </div>
            <div v-if="previewDetail.exampleOutput?.rawText" class="example-card preview-span-full">
              <div class="info-card-label">完整示例</div>
              <div class="detail-markdown" v-html="toMarkdownHtml(previewDetail.exampleOutput.rawText)" />
            </div>
          </div>
        </div>

        <div v-if="previewDetail.faqs?.length" class="detail-section">
          <div class="detail-section-title">常见问题</div>
          <div class="variable-list">
            <div v-for="(item, index) in previewDetail.faqs || []" :key="`${index}-${item.question}`" class="variable-item">
              <div class="variable-name">{{ item.question || `问题 ${index + 1}` }}</div>
              <div class="detail-markdown" v-html="toMarkdownHtml(item.answer)" />
            </div>
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<style scoped>
.review-page {
  display: grid;
  gap: 20px;
}

.page-breadcrumb {
  margin-bottom: 16px;
  color: #94a3b8;
  font-size: 13px;
}

.review-stats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px;
  margin-top: 24px;
}

.stat-card {
  padding: 18px 20px;
  border: 1px solid rgba(226, 232, 240, 0.92);
  border-radius: 20px;
  background: linear-gradient(180deg, #fbfdff 0%, #f7faff 100%);
}

.stat-label {
  color: #64748b;
  font-size: 13px;
}

.stat-value {
  margin-top: 10px;
  font-size: 28px;
  font-weight: 700;
}

.review-filter-grid {
  grid-template-columns: 2fr 1fr 1fr 1fr 1fr 1fr auto;
}

.review-tabs {
  display: flex;
  gap: 10px;
  margin-top: 8px;
}

.review-tab {
  border: 1px solid rgba(226, 232, 240, 0.92);
  border-radius: 999px;
  background: #fff;
  color: #475569;
  padding: 8px 16px;
  cursor: pointer;
}

.review-tab.active {
  border-color: #1677ff;
  color: #1677ff;
  background: rgba(22, 119, 255, 0.08);
}

.review-layout {
  display: block;
}

.review-list-card {
  min-width: 0;
}

.skill-table-main {
  cursor: pointer;
}

.skill-table-title {
  font-weight: 600;
  color: #0f172a;
}

.skill-table-subline {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
  line-height: 1.5;
}

.skill-table-tags-text {
  white-space: pre-wrap;
  word-break: break-word;
}

.skill-cell {
  cursor: pointer;
}

.review-empty {
  min-height: 520px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
}

.modal-empty {
  min-height: 280px;
}

.detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.detail-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-title {
  font-size: 22px;
  font-weight: 700;
}

.detail-meta {
  margin-top: 6px;
  color: #64748b;
  font-size: 13px;
}

.preview-card {
  overflow: hidden;
  border: 1px solid rgba(226, 232, 240, 0.92);
  border-radius: 24px;
  background: #fff;
  margin-bottom: 18px;
}

.preview-modal-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.preview-modal-hero {
  margin-bottom: 0;
}

.modal-section-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.preview-cover {
  display: block;
  width: 100%;
  height: 180px;
  object-fit: cover;
}

.preview-content {
  padding: 18px;
}

.preview-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 12px;
  margin-top: 14px;
  color: #64748b;
  font-size: 13px;
}

.preview-category-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.preview-category {
  display: inline-flex;
  padding: 5px 10px;
  border-radius: 999px;
  background: #0f172a;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
}

.preview-title {
  margin-top: 12px;
  font-size: 22px;
  font-weight: 700;
  color: #0f172a;
}

.preview-summary {
  margin-top: 10px;
  line-height: 1.8;
  color: #475569;
}

.preview-badges,
.preview-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.preview-repo-link {
  margin-top: 10px;
  word-break: break-all;
  color: #475569;
}

.preview-repo-link a {
  color: #1677ff;
}

.preview-repo-label {
  font-weight: 700;
  color: #0f172a;
}

.preview-tag,
.preview-chip {
  display: inline-flex;
  padding: 6px 10px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
  font-size: 12px;
}

.detail-section {
  margin-top: 18px;
}

.detail-section-title {
  margin-bottom: 10px;
  font-weight: 700;
  color: #0f172a;
}

.detail-text {
  color: #475569;
  line-height: 1.9;
  white-space: pre-wrap;
}

.detail-muted {
  color: #94a3b8;
  font-size: 13px;
}

.content-info-grid,
.example-grid {
  display: grid;
  gap: 12px;
}

.content-info-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.info-card,
.example-card,
.variable-item {
  padding: 14px 16px;
  border: 1px solid rgba(226, 232, 240, 0.92);
  border-radius: 18px;
  background: #fff;
}

.info-card-label {
  color: #64748b;
  font-size: 12px;
}

.info-card-value,
.example-value {
  margin-top: 8px;
  color: #0f172a;
  line-height: 1.75;
}

.example-value.multiline {
  white-space: pre-wrap;
}

.preview-span-full {
  grid-column: 1 / -1;
}

.variable-list {
  display: grid;
  gap: 12px;
}

.variable-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.variable-name {
  font-weight: 700;
  color: #0f172a;
}

.variable-required {
  color: #1677ff;
  font-size: 12px;
}

.variable-meta,
.variable-desc {
  margin-top: 6px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.7;
}

.detail-markdown {
  color: #475569;
  line-height: 1.9;
}

.detail-markdown :deep(h1),
.detail-markdown :deep(h2),
.detail-markdown :deep(h3),
.detail-markdown :deep(h4) {
  margin: 16px 0 8px;
  color: #0f172a;
  font-weight: 700;
}

.detail-markdown :deep(p),
.detail-markdown :deep(ul),
.detail-markdown :deep(ol),
.detail-markdown :deep(blockquote),
.detail-markdown :deep(pre) {
  margin: 10px 0;
}

.detail-markdown :deep(ul),
.detail-markdown :deep(ol) {
  padding-left: 20px;
}

.detail-markdown :deep(code) {
  padding: 2px 6px;
  border-radius: 6px;
  background: #e2e8f0;
  font-size: 12px;
}

.detail-markdown :deep(pre) {
  padding: 14px 16px;
  border-radius: 16px;
  background: #0f172a;
  color: #e2e8f0;
  overflow: auto;
}

.detail-markdown :deep(pre code) {
  padding: 0;
  background: transparent;
  color: inherit;
}

.detail-markdown :deep(a) {
  color: #1677ff;
}

.prompt-block {
  margin-top: 0;
  margin-bottom: 0;
  padding: 16px;
  border-radius: 20px;
  background: #0f172a;
  color: #e2e8f0;
  overflow: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  line-height: 1.75;
}

.prompt-card {
  overflow: hidden;
  border: 1px solid rgba(15, 23, 42, 0.08);
  border-radius: 20px;
  background: #0b1120;
}

.prompt-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0;
  padding: 12px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  color: #e2e8f0;
}

.meta-grid {
  display: grid;
  gap: 12px;
  color: #475569;
  line-height: 1.8;
}

.faq-list {
  display: grid;
  gap: 12px;
}

.faq-item {
  padding: 14px 16px;
  border: 1px solid rgba(226, 232, 240, 0.92);
  border-radius: 18px;
  background: #fff;
}

.faq-question {
  font-weight: 700;
  color: #0f172a;
}

.faq-answer {
  margin-top: 8px;
  color: #64748b;
  line-height: 1.8;
  white-space: pre-wrap;
}

.history-list {
  display: grid;
  gap: 12px;
}

.history-item {
  padding: 14px 16px;
  border: 1px solid rgba(226, 232, 240, 0.92);
  border-radius: 18px;
  background: #fff;
}

.history-action {
  font-weight: 700;
  color: #0f172a;
}

.history-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.history-operator {
  color: #64748b;
  font-size: 12px;
}

.history-desc,
.history-time {
  margin-top: 6px;
  color: #64748b;
  font-size: 13px;
}

.risk-badge {
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.risk-badge.is-normal {
  background: #f0fdf4;
  color: #15803d;
}

.risk-badge.is-warning {
  background: #fff7ed;
  color: #c2410c;
}

.risk-badge.is-blocked {
  background: #fef2f2;
  color: #b91c1c;
}

.risk-badge.is-pending {
  background: #eff6ff;
  color: #1d4ed8;
}

.reminder-card {
  margin-top: 18px;
  padding: 16px 18px;
  border: 1px solid #fdba74;
  border-radius: 20px;
  background: #fff7ed;
  color: #9a3412;
  line-height: 1.8;
}

.review-action-group {
  width: 100%;
}

.review-action-help {
  display: grid;
  gap: 6px;
  margin-top: 12px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.7;
}

.approve-option-list {
  display: grid;
  gap: 10px;
}

.revision-field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.review-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 22px;
}

@media (max-width: 1024px) {
  .modal-section-grid,
  .content-info-grid,
  .example-grid,
  .preview-meta-grid,
  .revision-field-grid,
  .review-stats {
    grid-template-columns: 1fr;
  }
}
</style>
