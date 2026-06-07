<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { Drawer as ADrawer, Empty as AEmpty, message, Modal } from "ant-design-vue";

import {
  approveGithubSkillImport,
  batchImportGithubSkills,
  createGithubSkillImport,
  getGithubSkillBatchDetail,
  getGithubSkillImports,
  parseGithubSkill,
  rejectGithubSkillImport,
} from "@/api";
import { adminRoleOptions, loadAdminRole, saveAdminRole } from "@/api/admin/admin-role";
import type {
  AdminRole,
  GithubSkillBatchDetail,
  GithubSkillBatchImportResult,
  GithubSkillImportListItem,
  GithubSkillParseResult,
} from "@/types";

const currentRole = ref<AdminRole>(loadAdminRole());
const parsing = ref(false);
const creating = ref(false);
const loading = ref(false);
const batchSubmitting = ref(false);
const batchLoading = ref(false);
const batchDrawerOpen = ref(false);
const parsed = ref<GithubSkillParseResult | null>(null);
const batchResult = ref<GithubSkillBatchImportResult | null>(null);
const batchDetail = ref<GithubSkillBatchDetail | null>(null);
const items = ref<GithubSkillImportListItem[]>([]);
const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
});

const filters = reactive({
  status: undefined as string | undefined,
});

const form = reactive({
  githubUrl: "",
  title: "",
  summary: "",
  category: "",
  skillType: "",
  difficulty: "",
  tagsText: "",
});

const batchForm = reactive({
  mode: "create_import" as "parse_only" | "create_import" | "submit_review",
  submitReview: true,
  autoPublish: false,
  defaultCategory: "",
  defaultSkillType: "",
  defaultDifficulty: "",
  urlsText: "",
});

const statusOptions = [
  { label: "全部状态", value: undefined },
  { label: "已解析", value: "parsed" },
  { label: "待审核", value: "pending_review" },
  { label: "已批准", value: "approved" },
  { label: "已导入", value: "imported" },
  { label: "已拒绝", value: "rejected" },
];

const batchModeOptions = [
  { label: "仅解析", value: "parse_only" },
  { label: "创建草稿", value: "create_import" },
  { label: "提交审核", value: "submit_review" },
];

const canCreate = computed(() => Boolean(parsed.value && form.githubUrl.trim() && form.title.trim() && form.summary.trim()));
const batchUrlList = computed(() =>
  batchForm.urlsText
    .split(/\n+/)
    .map((item) => item.trim())
    .filter(Boolean),
);
const canSubmitBatch = computed(() => batchUrlList.value.length > 0 && batchUrlList.value.length <= 50);

function tagsArray() {
  return form.tagsText
    .split(/[,\n，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function statusColor(status: string) {
  if (status === "imported") return "green";
  if (status === "pending_review") return "blue";
  if (status === "approved") return "cyan";
  if (status === "rejected" || status === "failed") return "red";
  if (status === "duplicate") return "orange";
  return "default";
}

async function loadItems() {
  loading.value = true;
  try {
    const response = await getGithubSkillImports(
      {
        status: filters.status,
        page: pagination.page,
        pageSize: pagination.pageSize,
      },
      currentRole.value,
    );
    items.value = response.items;
    pagination.total = response.total;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载 GitHub 收录列表失败");
  } finally {
    loading.value = false;
  }
}

async function handleParse() {
  if (!form.githubUrl.trim()) {
    message.warning("请输入 GitHub 仓库地址");
    return;
  }
  parsing.value = true;
  try {
    const result = await parseGithubSkill(form.githubUrl.trim(), currentRole.value);
    parsed.value = result;
    form.title = result.parsed.title;
    form.summary = result.parsed.summary;
    form.category = result.parsed.category || "";
    form.skillType = result.parsed.skill_type || "";
    form.difficulty = result.parsed.difficulty || "";
    form.tagsText = result.parsed.tags.join(", ");
    message.success("解析成功");
  } catch (error) {
    message.error(error instanceof Error ? error.message : "解析失败");
  } finally {
    parsing.value = false;
  }
}

async function handleCreateImport() {
  if (!canCreate.value) return;
  creating.value = true;
  try {
    await createGithubSkillImport(
      {
        github_url: form.githubUrl.trim(),
        title: form.title.trim(),
        summary: form.summary.trim(),
        category: form.category || undefined,
        skill_type: form.skillType || undefined,
        difficulty: (form.difficulty as "beginner" | "intermediate" | "advanced") || undefined,
        tags: tagsArray(),
      },
      currentRole.value,
    );
    message.success("已创建导入草稿");
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "创建导入草稿失败");
  } finally {
    creating.value = false;
  }
}

async function handleBatchImport() {
  if (!canSubmitBatch.value) {
    message.warning("请填写 1 到 50 个 GitHub URL");
    return;
  }
  batchSubmitting.value = true;
  try {
    const result = await batchImportGithubSkills(
      {
        mode: batchForm.mode,
        submit_review: batchForm.submitReview,
        auto_publish: batchForm.autoPublish,
        default_category: batchForm.defaultCategory || undefined,
        default_skill_type: batchForm.defaultSkillType || undefined,
        default_difficulty: (batchForm.defaultDifficulty as "beginner" | "intermediate" | "advanced") || undefined,
        items: batchUrlList.value.map((github_url) => ({ github_url })),
      },
      currentRole.value,
    );
    batchResult.value = result;
    message.success(`批量任务已创建，成功 ${result.success_count} 条`);
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "批量导入失败");
  } finally {
    batchSubmitting.value = false;
  }
}

async function openBatchDetail(batchId: string) {
  batchLoading.value = true;
  batchDrawerOpen.value = true;
  try {
    batchDetail.value = await getGithubSkillBatchDetail(batchId, currentRole.value);
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载批次详情失败");
  } finally {
    batchLoading.value = false;
  }
}

async function handleApprove(record: GithubSkillImportListItem) {
  try {
    await approveGithubSkillImport(
      record.id,
      {
        publish: true,
        is_featured: false,
      },
      currentRole.value,
    );
    message.success("已审核并发布");
    await loadItems();
    if (record.batch_id) {
      await openBatchDetail(record.batch_id);
    }
  } catch (error) {
    message.error(error instanceof Error ? error.message : "审核发布失败");
  }
}

function handleReject(record: GithubSkillImportListItem) {
  Modal.confirm({
    title: "拒绝收录",
    content: "将使用默认原因“内容质量不足或许可证不明确”进行拒绝。",
    async onOk() {
      try {
        await rejectGithubSkillImport(record.id, "内容质量不足或许可证不明确", currentRole.value);
        message.success("已拒绝收录");
        await loadItems();
        if (record.batch_id) {
          await openBatchDetail(record.batch_id);
        }
      } catch (error) {
        message.error(error instanceof Error ? error.message : "拒绝失败");
      }
    },
  });
}

watch(currentRole, async (value) => {
  saveAdminRole(value);
  await loadItems();
});

watch(
  () => batchForm.mode,
  (value) => {
    if (value === "parse_only") {
      batchForm.submitReview = false;
      batchForm.autoPublish = false;
    } else if (value === "submit_review") {
      batchForm.submitReview = true;
    }
  },
);

onMounted(() => {
  void loadItems();
});
</script>

<template>
  <div class="github-skill-imports-page">
    <div class="page-card page-section">
      <div class="page-head">
        <div>
          <div class="page-title">GitHub Skill 收录</div>
          <div class="page-desc">支持单仓库解析导入、批量导入、审核发布和批次结果追踪。</div>
        </div>
        <a-select v-model:value="currentRole" :options="adminRoleOptions" style="width: 220px" />
      </div>

      <div class="two-column-layout">
        <section class="inner-panel">
          <div class="panel-title">单个仓库导入</div>
          <div class="filters-grid github-parse-grid">
            <a-input v-model:value="form.githubUrl" allow-clear placeholder="输入 GitHub URL，例如 https://github.com/muxuuu/serenity-skill.git" />
            <a-button type="primary" :loading="parsing" @click="handleParse">解析仓库</a-button>
          </div>

          <div v-if="parsed" class="parse-preview">
            <div class="preview-grid">
              <div><dt>仓库</dt><dd>{{ parsed.repo_full_name }}</dd></div>
              <div><dt>分支</dt><dd>{{ parsed.default_branch || "-" }}</dd></div>
              <div><dt>Star</dt><dd>{{ parsed.stars_count }}</dd></div>
              <div><dt>Fork</dt><dd>{{ parsed.forks_count }}</dd></div>
              <div><dt>License</dt><dd>{{ parsed.license || "-" }}</dd></div>
              <div><dt>文件</dt><dd>{{ parsed.skill_md_found ? "SKILL.md" : "README only" }}</dd></div>
            </div>

            <div class="github-draft-grid">
              <a-input v-model:value="form.title" placeholder="标题" />
              <a-input v-model:value="form.category" placeholder="分类 slug，如 engineering" />
              <a-input v-model:value="form.skillType" placeholder="类型，如 agent / workflow / prompt" />
              <a-input v-model:value="form.difficulty" placeholder="难度，如 beginner / intermediate / advanced" />
              <a-textarea v-model:value="form.summary" :rows="3" placeholder="摘要" />
              <a-textarea v-model:value="form.tagsText" :rows="2" placeholder="标签，逗号分隔" />
            </div>

            <div class="filter-actions">
              <a-button type="primary" :loading="creating" :disabled="!canCreate" @click="handleCreateImport">创建导入草稿</a-button>
            </div>
          </div>
        </section>

        <section class="inner-panel">
          <div class="panel-title">批量导入</div>
          <div class="batch-form-grid">
            <a-select v-model:value="batchForm.mode" :options="batchModeOptions" placeholder="导入模式" />
            <a-input v-model:value="batchForm.defaultCategory" placeholder="默认分类 slug" />
            <a-input v-model:value="batchForm.defaultSkillType" placeholder="默认类型" />
            <a-input v-model:value="batchForm.defaultDifficulty" placeholder="默认难度" />
          </div>
          <div class="batch-checks">
            <a-checkbox v-model:checked="batchForm.submitReview" :disabled="batchForm.mode === 'parse_only'">提交审核</a-checkbox>
            <a-checkbox v-model:checked="batchForm.autoPublish" :disabled="batchForm.mode === 'parse_only'">自动发布</a-checkbox>
            <div class="helper-text">每行一个 GitHub URL，最多 50 条。当前 {{ batchUrlList.length }} 条。</div>
          </div>
          <a-textarea
            v-model:value="batchForm.urlsText"
            :rows="10"
            placeholder="https://github.com/muxuuu/serenity-skill.git&#10;https://github.com/anthropics/skills"
          />
          <div class="filter-actions">
            <a-button type="primary" :loading="batchSubmitting" :disabled="!canSubmitBatch" @click="handleBatchImport">创建批量任务</a-button>
          </div>

          <div v-if="batchResult" class="batch-result-card">
            <div class="result-head">
              <div>
                <div class="result-title">最近批次结果</div>
                <div class="helper-text">Batch ID: {{ batchResult.batch_id }}</div>
              </div>
              <a-button @click="openBatchDetail(batchResult.batch_id)">查看详情</a-button>
            </div>
            <div class="result-stats">
              <a-tag color="blue">总数 {{ batchResult.total }}</a-tag>
              <a-tag color="green">成功 {{ batchResult.success_count }}</a-tag>
              <a-tag color="orange">重复 {{ batchResult.duplicate_count }}</a-tag>
              <a-tag color="red">失败 {{ batchResult.failed_count }}</a-tag>
            </div>
            <div class="mini-result-list">
              <div v-for="item in batchResult.items" :key="`${item.github_url}-${item.status}`" class="mini-result-item">
                <a-tag :color="statusColor(item.status)">{{ item.status }}</a-tag>
                <span class="result-url">{{ item.repo_full_name || item.github_url }}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <section class="page-card page-section list-panel">
      <div class="page-subhead">
        <div class="panel-title">导入记录</div>
      </div>
      <div class="filters-grid github-list-grid">
        <a-select v-model:value="filters.status" allow-clear placeholder="导入状态" :options="statusOptions" />
        <div class="filter-actions compact-actions">
          <a-button type="primary" @click="loadItems">筛选</a-button>
        </div>
      </div>

      <a-table :loading="loading" :data-source="items" row-key="id" :pagination="false">
        <a-table-column title="仓库" key="repo" :width="260">
          <template #default="{ record }: { record: GithubSkillImportListItem }">
            <div class="repo-cell">
              <div class="repo-name">{{ record.repo_full_name }}</div>
              <a :href="record.github_url" target="_blank" rel="noreferrer">{{ record.github_url }}</a>
            </div>
          </template>
        </a-table-column>
        <a-table-column title="标题" data-index="parsed_title" :width="180" />
        <a-table-column title="状态" key="status" :width="120">
          <template #default="{ record }: { record: GithubSkillImportListItem }">
            <a-tag :color="statusColor(record.import_status)">
              {{ record.import_status }}
            </a-tag>
          </template>
        </a-table-column>
        <a-table-column title="分类" data-index="parsed_category" :width="140" />
        <a-table-column title="类型" data-index="parsed_skill_type" :width="120" />
        <a-table-column title="Batch" key="batch" :width="140">
          <template #default="{ record }: { record: GithubSkillImportListItem }">
            <a-button v-if="record.batch_id" type="link" @click="openBatchDetail(record.batch_id)">查看批次</a-button>
            <span v-else>-</span>
          </template>
        </a-table-column>
        <a-table-column title="标签" key="tags" :width="220">
          <template #default="{ record }: { record: GithubSkillImportListItem }">
            <div class="tag-list">
              <a-tag v-for="tag in record.parsed_tags" :key="tag">{{ tag }}</a-tag>
            </div>
          </template>
        </a-table-column>
        <a-table-column title="操作" key="actions" :width="180">
          <template #default="{ record }: { record: GithubSkillImportListItem }">
            <div class="action-row">
              <a-button type="link" :disabled="record.import_status === 'imported'" @click="handleApprove(record)">通过</a-button>
              <a-button type="link" danger :disabled="record.import_status === 'rejected'" @click="handleReject(record)">拒绝</a-button>
            </div>
          </template>
        </a-table-column>
      </a-table>

      <div class="table-footer">
        <div>共 {{ pagination.total }} 条</div>
        <a-pagination
          v-model:current="pagination.page"
          v-model:page-size="pagination.pageSize"
          :total="pagination.total"
          show-size-changer
          @change="loadItems"
          @show-size-change="loadItems"
        />
      </div>
    </section>

    <ADrawer v-model:open="batchDrawerOpen" title="批次详情" width="760">
      <div v-if="batchDetail" class="batch-detail">
        <div class="result-stats">
          <a-tag color="blue">模式 {{ batchDetail.mode }}</a-tag>
          <a-tag color="green">成功 {{ batchDetail.success_count }}</a-tag>
          <a-tag color="orange">重复 {{ batchDetail.duplicate_count }}</a-tag>
          <a-tag color="red">失败 {{ batchDetail.failed_count }}</a-tag>
        </div>
        <div class="helper-text">创建时间：{{ batchDetail.created_at || "-" }}</div>

        <a-table :loading="batchLoading" :data-source="batchDetail.items" row-key="id" :pagination="false" size="small">
          <a-table-column title="仓库" data-index="repo_full_name" :width="220" />
          <a-table-column title="状态" key="import_status" :width="120">
            <template #default="{ record }: { record: GithubSkillImportListItem }">
              <a-tag :color="statusColor(record.import_status)">{{ record.import_status }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="标题" data-index="parsed_title" />
          <a-table-column title="错误" data-index="error_message" />
        </a-table>
      </div>
      <AEmpty v-else-if="!batchLoading" description="暂无批次详情" />
    </ADrawer>
  </div>
</template>

<style scoped>
.github-skill-imports-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.two-column-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 20px;
  margin-top: 20px;
}

.inner-panel {
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  padding: 18px;
  background: #fff;
}

.panel-title {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}

.page-subhead {
  margin-bottom: 16px;
}

.github-parse-grid {
  grid-template-columns: minmax(0, 1fr) auto;
  margin-top: 16px;
}

.github-list-grid {
  grid-template-columns: 220px auto;
  margin-bottom: 18px;
}

.batch-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 16px;
  margin-bottom: 12px;
}

.batch-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  margin-bottom: 12px;
}

.helper-text {
  font-size: 12px;
  color: #64748b;
}

.parse-preview {
  margin-top: 20px;
  border-radius: 16px;
  background: #f8fafc;
  padding: 18px;
}

.preview-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.preview-grid dt {
  font-size: 12px;
  color: #64748b;
}

.preview-grid dd {
  margin: 6px 0 0;
  font-weight: 600;
}

.github-draft-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.filter-actions {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.compact-actions {
  margin-top: 0;
  justify-content: flex-start;
}

.repo-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.repo-name {
  font-weight: 600;
  color: #0f172a;
}

.tag-list,
.action-row,
.result-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.batch-result-card {
  margin-top: 18px;
  border-radius: 16px;
  background: #f8fafc;
  padding: 16px;
}

.result-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.result-title {
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

.mini-result-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.mini-result-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.result-url {
  color: #334155;
  word-break: break-all;
}

.batch-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (max-width: 1200px) {
  .two-column-layout,
  .github-draft-grid,
  .batch-form-grid,
  .preview-grid {
    grid-template-columns: 1fr;
  }
}
</style>
