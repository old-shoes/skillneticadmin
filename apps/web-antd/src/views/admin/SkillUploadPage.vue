<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { message } from "ant-design-vue";
import { useRouter } from "vue-router";

import {
  createAdminSkillSubmissionDraft,
  getSkillSubmissionMeta,
  submitAdminSkillSubmission,
  updateAdminSkillSubmissionDraft,
} from "@/api";
import { adminRoleOptions, loadAdminRole, saveAdminRole } from "@/api/admin/admin-role";
import {
  coverOptions,
  type AdminRole,
  type SkillType,
  type SkillSubmissionDraftPayload,
  type SkillSubmissionMeta,
  type SubmissionAdminRole,
} from "@/types";

const router = useRouter();
type PromptInputMode = "manual" | "markdown";

const PROMPT_MD_MAX_BYTES = 200 * 1024;
const PROMPT_MAX_LENGTH = 50000;
const CUSTOM_PROMPT_ROLE_VALUE = "自定义角色";

const createRoleOptions = adminRoleOptions.filter((item) => item.value === "content_admin" || item.value === "super_admin");

function normalizeRole(role: AdminRole): SubmissionAdminRole {
  return role === "super_admin" ? "super_admin" : "content_admin";
}

const currentRole = ref<SubmissionAdminRole>(normalizeRole(loadAdminRole()));
const loading = ref(false);
const saving = ref(false);
const submitting = ref(false);
const draftId = ref("");
const meta = ref<SkillSubmissionMeta | null>(null);
const promptInputMode = ref<PromptInputMode>("manual");
const promptFileInput = ref<HTMLInputElement | null>(null);
const promptRoleSelectValue = ref("");
const tagsInput = ref("");

const form = reactive({
  title: "",
  summary: "",
  description: "",
  categoryId: "",
  categoryIds: [] as string[],
  tags: [] as string[],
  skillType: "prompt" as SkillType,
  recommendedModels: [] as string[],
  coverImage: coverOptions[0],
  useCases: [] as string[],
  promptRole: "",
  systemPrompt: "",
  promptFileName: "" as string | null,
});

const statText = computed(() => (draftId.value ? `草稿 ID：${draftId.value}` : "未创建草稿"));
const usingCustomPromptRole = computed(() => Boolean(form.promptRole.trim()) && !meta.value?.promptRoles.includes(form.promptRole));
const categoryOptions = computed(() =>
  (meta.value?.categoryTree || []).flatMap((parent) =>
    (parent.children || []).map((child) => ({
      label: `${parent.name} / ${child.name}`,
      value: child.id,
    })),
  ),
);

function parseList(value: string): string[] {
  return value
    .split(/[\n,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function handleTagsInputChange(event: Event) {
  const target = event.target as HTMLInputElement;
  tagsInput.value = target.value;
  form.tags = parseList(target.value);
}

function handlePromptRoleChange(value: string) {
  promptRoleSelectValue.value = value;
  if (value === CUSTOM_PROMPT_ROLE_VALUE) {
    form.promptRole = usingCustomPromptRole.value ? form.promptRole : "";
    return;
  }
  form.promptRole = value;
}

function handleCategoryChange(values: string[]) {
  form.categoryIds = values;
  form.categoryId = values[0] || "";
}

async function handlePromptMdFile(file: File) {
  if (!file.name.toLowerCase().endsWith(".md")) {
    message.error("只支持上传 .md Markdown 文件");
    return;
  }
  if (file.size > PROMPT_MD_MAX_BYTES) {
    message.error("Markdown 文件不能超过 200 KB");
    return;
  }
  try {
    const content = await file.text();
    if (content.length > PROMPT_MAX_LENGTH) {
      message.error("Markdown 内容过长，Prompt 不能超过 50000 个字符");
      return;
    }
    promptInputMode.value = "markdown";
    form.promptFileName = file.name;
    form.systemPrompt = content;
    message.success("Markdown 内容已写入 Prompt 模板");
  } catch (error) {
    message.error(error instanceof Error ? error.message : "读取 Markdown 文件失败");
  }
}

function switchToManual() {
  promptInputMode.value = "manual";
  form.promptFileName = "";
  if (promptFileInput.value) {
    promptFileInput.value.value = "";
  }
}

function clearPromptFile() {
  form.promptFileName = "";
  form.systemPrompt = "";
  if (promptFileInput.value) {
    promptFileInput.value.value = "";
  }
}

function buildPayload(): SkillSubmissionDraftPayload {
  const categoryIds = [...new Set(form.categoryIds.filter(Boolean))];
  return {
    title: form.title.trim(),
    summary: form.summary.trim(),
    description: form.description.trim() || undefined,
    categoryId: categoryIds[0] || form.categoryId || undefined,
    categoryIds: categoryIds.length ? categoryIds : undefined,
    tags: form.tags.map((item) => item.trim()).filter(Boolean),
    skillType: form.skillType,
    recommendedModels: [...new Set(form.recommendedModels.filter(Boolean))],
    coverImage: form.coverImage || undefined,
    useCases: [...new Set(form.useCases.filter(Boolean))],
    promptRole: form.promptRole.trim() || undefined,
    promptFileName: form.promptFileName?.trim() || undefined,
    systemPrompt: form.systemPrompt.trim() || undefined,
  };
}

function validateBeforeSubmit(payload: SkillSubmissionDraftPayload) {
  if (!payload.title || payload.title.length < 2 || payload.title.length > 50) {
    return "标题需填写 2-50 个字符";
  }
  if (!payload.summary || payload.summary.length < 10 || payload.summary.length > 80) {
    return "摘要需填写 10-80 个字符";
  }
  if (payload.description && (payload.description.length < 20 || payload.description.length > 500)) {
    return "详细介绍填写后需在 20-500 个字符之间";
  }
  if (!payload.categoryIds?.length && !payload.categoryId) {
    return "请选择分类";
  }
  if (!payload.tags || payload.tags.length < 1 || payload.tags.length > 8) {
    return "标签需填写 1-8 个";
  }
  if (!payload.skillType) {
    return "请选择 Skill 类型";
  }
  if (!payload.useCases || payload.useCases.length < 1) {
    return "至少选择 1 个适用场景";
  }
  if (!payload.promptRole) {
    return "请填写 Prompt 角色";
  }
  if (!payload.systemPrompt || payload.systemPrompt.length < 20 || payload.systemPrompt.length > 50000) {
    return "Prompt 模板需填写 20-50000 个字符";
  }
  return null;
}

async function ensureDraft() {
  if (draftId.value) {
    return draftId.value;
  }
  const draft = await createAdminSkillSubmissionDraft(
    {
      title: form.title.trim(),
      summary: form.summary.trim(),
    },
    currentRole.value,
  );
  draftId.value = draft.id;
  return draft.id;
}

async function loadMeta() {
  loading.value = true;
  try {
    meta.value = await getSkillSubmissionMeta();
    if (meta.value.skillTypeOptions.length > 0) {
      form.skillType = meta.value.skillTypeOptions[0]?.value || "prompt";
    }
    if (!form.promptRole && meta.value.promptRoles.length > 0) {
      form.promptRole = meta.value.promptRoles[0] || "";
    }
    promptRoleSelectValue.value = usingCustomPromptRole.value ? CUSTOM_PROMPT_ROLE_VALUE : form.promptRole;
    tagsInput.value = form.tags.join(", ");
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载 Skill 上传配置失败");
  } finally {
    loading.value = false;
  }
}

async function saveDraft() {
  saving.value = true;
  try {
    const id = await ensureDraft();
    await updateAdminSkillSubmissionDraft(id, buildPayload(), currentRole.value);
    tagsInput.value = form.tags.join(", ");
    message.success("Skill 草稿已保存");
  } catch (error) {
    message.error(error instanceof Error ? error.message : "保存草稿失败");
  } finally {
    saving.value = false;
  }
}

async function submit() {
  submitting.value = true;
  try {
    const payload = buildPayload();
    const validationError = validateBeforeSubmit(payload);
    if (validationError) {
      message.error(validationError);
      return;
    }
    const id = await ensureDraft();
    await updateAdminSkillSubmissionDraft(id, payload, currentRole.value);
    await submitAdminSkillSubmission(id, {}, currentRole.value);
    message.success("Skill 已提交审核");
    await router.push({
      path: "/admin/skill-submissions",
      query: { selected: id },
    });
  } catch (error) {
    message.error(error instanceof Error ? error.message : "提交 Skill 失败");
  } finally {
    submitting.value = false;
  }
}

function handleRoleChange(value: SubmissionAdminRole) {
  currentRole.value = value;
  saveAdminRole(value);
}

onMounted(() => {
  void loadMeta();
});
</script>

<template>
  <div class="skill-upload-page">
    <div class="page-card page-section">
      <div class="page-head">
        <div>
          <div class="page-title">上传 Skill</div>
          <div class="page-desc">后台创建管理员代提交 Skill，保存草稿或直接提交到审核队列。</div>
        </div>
        <div class="head-actions">
          <a-select
            :value="currentRole"
            :options="createRoleOptions"
            style="width: 220px"
            @update:value="handleRoleChange"
          />
          <a-button @click="router.push('/admin/skills')">返回 Skill 库</a-button>
          <a-button :loading="saving" @click="saveDraft">保存草稿</a-button>
          <a-button type="primary" :loading="submitting" @click="submit">提交审核</a-button>
        </div>
      </div>

      <div class="draft-status">
        <a-tag color="blue">{{ statText }}</a-tag>
      </div>

      <a-spin :spinning="loading">
        <div class="form-grid">
          <section class="page-card page-section section-card">
            <h3>基础信息</h3>
            <div class="two-col-grid">
              <a-form-item label="标题" required>
                <a-input v-model:value="form.title" show-count :maxlength="50" />
              </a-form-item>
              <a-form-item label="分类" required>
                <a-select
                  :value="form.categoryIds"
                  mode="multiple"
                  :options="categoryOptions"
                  placeholder="选择二级分类，首个为主分类"
                  show-search
                  option-filter-prop="label"
                  @update:value="handleCategoryChange"
                />
              </a-form-item>
            </div>

            <a-form-item label="摘要" required>
              <a-textarea v-model:value="form.summary" :rows="3" show-count :maxlength="80" />
            </a-form-item>

            <a-form-item label="详细介绍">
              <a-textarea
                v-model:value="form.description"
                :rows="5"
                show-count
                :maxlength="500"
                placeholder="可选。填写后长度需在 20-500 字符之间，支持 Markdown。"
              />
            </a-form-item>

            <a-form-item label="标签" required>
              <a-input
                :value="tagsInput"
                placeholder="用逗号或换行分隔，例如：文案，营销，社交媒体"
                @input="handleTagsInputChange"
              />
            </a-form-item>

            <div class="two-col-grid">
              <a-form-item label="Skill 类型" required>
                <a-select
                  v-model:value="form.skillType"
                  :options="meta?.skillTypeOptions"
                  placeholder="选择 Skill 类型"
                />
              </a-form-item>
              <a-form-item label="推荐模型">
                <a-select
                  v-model:value="form.recommendedModels"
                  mode="multiple"
                  :options="meta?.modelOptions"
                  placeholder="选择推荐模型"
                />
              </a-form-item>
            </div>

            <div class="two-col-grid">
              <a-form-item label="适用场景" required>
                <a-select
                  v-model:value="form.useCases"
                  mode="multiple"
                  :options="meta?.useCaseOptions.map((item) => ({ label: item.label, value: item.value }))"
                  placeholder="至少选择 1 个场景"
                />
              </a-form-item>
              <a-form-item label="封面">
                <a-select
                  v-model:value="form.coverImage"
                  :options="coverOptions.map((item) => ({ label: item.split('/').pop(), value: item }))"
                />
              </a-form-item>
            </div>
          </section>

          <section class="page-card page-section section-card">
            <h3>Prompt 信息</h3>
            <div class="two-col-grid">
              <a-form-item label="Prompt 角色" required>
                <a-select
                  :value="promptRoleSelectValue"
                  :options="[
                    ...(meta?.promptRoles.map((item) => ({ label: item, value: item })) || []),
                    { label: CUSTOM_PROMPT_ROLE_VALUE, value: CUSTOM_PROMPT_ROLE_VALUE },
                  ]"
                  placeholder="选择 Prompt 角色"
                  @update:value="handlePromptRoleChange"
                />
              </a-form-item>
              <a-form-item label="Prompt 输入方式" required>
                <div class="prompt-mode-grid">
                  <button
                    type="button"
                    class="prompt-mode-card"
                    :class="{ active: promptInputMode === 'manual' }"
                    @click="switchToManual"
                  >
                    <div class="prompt-mode-title">手动输入</div>
                    <div class="prompt-mode-desc">直接填写系统 Prompt</div>
                  </button>
                  <button
                    type="button"
                    class="prompt-mode-card"
                    :class="{ active: promptInputMode === 'markdown' }"
                    @click="promptInputMode = 'markdown'"
                  >
                    <div class="prompt-mode-title">上传 Markdown</div>
                    <div class="prompt-mode-desc">上传 .md 文件自动写入 Prompt</div>
                  </button>
                </div>
              </a-form-item>
            </div>

            <a-form-item v-if="usingCustomPromptRole || form.promptRole === ''" label="自定义角色名称" required>
              <a-input
                v-model:value="form.promptRole"
                :maxlength="100"
                placeholder="输入自定义 Prompt 角色"
              />
            </a-form-item>

            <input
              ref="promptFileInput"
              type="file"
              accept=".md,text/markdown,text/plain"
              class="hidden-file-input"
              @change="
                (event) => {
                  const file = (event.target as HTMLInputElement).files?.[0];
                  if (file) {
                    void handlePromptMdFile(file);
                  }
                }
              "
            />

            <a-form-item v-if="promptInputMode === 'markdown'" label="Markdown 文件" required>
              <div class="prompt-upload-box">
                <div class="prompt-upload-text">
                  <div class="prompt-upload-name">{{ form.promptFileName || '尚未上传 Markdown 文件' }}</div>
                  <div class="prompt-upload-desc">
                    {{ form.promptFileName || '选择 .md 文件后会自动写入 Prompt 模板' }}
                  </div>
                </div>
                <div class="prompt-upload-actions">
                  <a-button @click="promptFileInput?.click()">
                    {{ form.promptFileName ? "替换文件" : "选择 .md 文件" }}
                  </a-button>
                  <a-button v-if="form.promptFileName" @click="clearPromptFile">清空文件</a-button>
                </div>
              </div>
            </a-form-item>

            <a-form-item v-if="promptInputMode === 'manual'" label="Prompt 模板" required>
              <a-textarea
                v-model:value="form.systemPrompt"
                :rows="14"
                show-count
                :maxlength="50000"
                placeholder="填写完整系统 Prompt。提交审核时至少 20 个字符。"
              />
            </a-form-item>

            <a-form-item v-else label="Prompt 预览" required>
              <a-textarea
                :value="form.systemPrompt"
                :rows="14"
                readonly
                placeholder="上传 Markdown 后会显示内容"
              />
            </a-form-item>
          </section>
        </div>
      </a-spin>
    </div>
  </div>
</template>

<style scoped>
.skill-upload-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: flex-end;
}

.draft-status {
  margin: 20px 0 8px;
}

.form-grid {
  display: grid;
  gap: 20px;
}

.section-card h3 {
  margin: 0 0 20px;
  font-size: 18px;
}

.two-col-grid {
  display: grid;
  gap: 16px;
}

.two-col-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.prompt-mode-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.prompt-mode-card {
  border: 1px solid rgba(203, 213, 225, 0.9);
  border-radius: 16px;
  background: #fff;
  padding: 16px;
  text-align: left;
  transition: all 0.2s ease;
  cursor: pointer;
}

.prompt-mode-card.active {
  border-color: #1677ff;
  background: rgba(22, 119, 255, 0.08);
}

.prompt-mode-title {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.prompt-mode-desc {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
}

.hidden-file-input {
  display: none;
}

.prompt-upload-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border: 1px dashed rgba(203, 213, 225, 0.9);
  border-radius: 16px;
  background: rgba(248, 250, 252, 0.9);
  padding: 16px;
}

.prompt-upload-text {
  min-width: 0;
}

.prompt-upload-name {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  word-break: break-all;
}

.prompt-upload-desc {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
}

.prompt-upload-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 1100px) {
  .page-head {
    flex-direction: column;
  }

  .head-actions {
    justify-content: flex-start;
  }

  .two-col-grid,
  .prompt-mode-grid,
  .prompt-upload-box {
    grid-template-columns: 1fr;
  }

  .prompt-upload-box {
    align-items: flex-start;
  }
}
</style>
