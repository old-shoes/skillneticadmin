<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { message } from "ant-design-vue";
import { MdEditor } from "md-editor-v3";
import { createAdminTutorial, getAdminTutorialDetail, getTutorialCategories, getTutorialTags, publishAdminTutorial, updateAdminTutorial } from "@/api";
import { coverOptions, difficultyOptions, statusOptions, type TutorialCategory, type TutorialPayload, type TutorialTagListItem } from "@/types";

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const saving = ref(false);
const categories = ref<TutorialCategory[]>([]);
const tags = ref<TutorialTagListItem[]>([]);
const tutorialId = computed(() => route.params.id as string | undefined);
const isEdit = computed(() => Boolean(tutorialId.value));

const form = reactive<TutorialPayload>({
  title: "",
  slug: "",
  summary: "",
  contentMarkdown: "",
  categoryId: "",
  tagIds: [],
  difficulty: "beginner",
  readTimeMinutes: 10,
  coverImage: coverOptions[0],
  coverIcon: "default",
  learningPoints: [""],
  suitableFor: [""],
  promptBlocks: [{ title: "", description: "", content: "", sortOrder: 1 }],
  seoTitle: "",
  seoDescription: "",
  isFeatured: false,
  isBeginner: true,
  status: "draft",
});

function normalizeLines(values: string[]) {
  return values.map((item) => item.trim()).filter(Boolean);
}

function addLine(target: "learningPoints" | "suitableFor") {
  form[target].push("");
}

function removeLine(target: "learningPoints" | "suitableFor", index: number) {
  form[target].splice(index, 1);
  if (form[target].length === 0) {
    form[target].push("");
  }
}

function addPromptBlock() {
  form.promptBlocks.push({
    title: "",
    description: "",
    content: "",
    sortOrder: form.promptBlocks.length + 1,
  });
}

function removePromptBlock(index: number) {
  form.promptBlocks.splice(index, 1);
  if (form.promptBlocks.length === 0) {
    addPromptBlock();
  }
}

function movePromptBlock(index: number, direction: -1 | 1) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= form.promptBlocks.length) {
    return;
  }
  const current = form.promptBlocks[index];
  const target = form.promptBlocks[nextIndex];
  if (!current || !target) {
    return;
  }
  form.promptBlocks[index] = target;
  form.promptBlocks[nextIndex] = current;
}

function generateSlug() {
  const nextSlug = form.title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5\s-]/g, "")
    .replace(/[\u4e00-\u9fa5]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  if (!nextSlug) {
    message.warning("请先填写可用于生成 slug 的英文标题");
    return;
  }
  form.slug = nextSlug;
}

const seoPreviewTitle = computed(() => (form.seoTitle || "").trim() || form.title.trim() || "教程标题预览");
const seoPreviewDescription = computed(() => (form.seoDescription || "").trim() || form.summary.trim() || "教程摘要预览");
const seoPreviewPath = computed(() => `/tutorials/${form.slug || "your-slug"}`);

function buildPayload(statusOverride?: TutorialPayload["status"]): TutorialPayload {
  return {
    ...form,
    status: statusOverride || form.status,
    learningPoints: normalizeLines(form.learningPoints),
    suitableFor: normalizeLines(form.suitableFor),
    promptBlocks: form.promptBlocks
      .map((item, index) => ({
        ...item,
        title: item.title.trim(),
        description: item.description?.trim() || "",
        content: item.content.trim(),
        sortOrder: index + 1,
      }))
      .filter((item) => item.title && item.content),
  };
}

function validatePayload(payload: TutorialPayload, isPublishing: boolean) {
  if (!payload.title.trim() || payload.title.trim().length < 2 || payload.title.trim().length > 100) {
    return "标题需填写 2-100 个字符";
  }
  if (!payload.slug.trim() || !/^[a-z0-9-]+$/.test(payload.slug.trim())) {
    return "Slug 仅支持小写字母、数字和短横线";
  }
  if (!payload.summary.trim() || payload.summary.trim().length < 20 || payload.summary.trim().length > 200) {
    return "摘要需填写 20-200 个字符";
  }
  if (!payload.categoryId) {
    return "请选择分类";
  }
  if (payload.readTimeMinutes < 1) {
    return "阅读时间必须大于 0";
  }
  if ((payload.seoTitle || "").length > 160) {
    return "SEO 标题不能超过 160 个字符";
  }
  if ((payload.seoDescription || "").length > 300) {
    return "SEO 描述不能超过 300 个字符";
  }
  if (isPublishing && !payload.contentMarkdown.trim()) {
    return "发布前需要填写正文内容";
  }
  return null;
}

async function loadOptions() {
  const [categoryRows, tagRows] = await Promise.all([getTutorialCategories(), getTutorialTags()]);
  categories.value = categoryRows;
  tags.value = tagRows;
}

async function loadDetail() {
  if (!tutorialId.value) return;
  loading.value = true;
  try {
    const detail = await getAdminTutorialDetail(tutorialId.value);
    form.title = detail.title;
    form.slug = detail.slug;
    form.summary = detail.summary;
    form.contentMarkdown = detail.contentMarkdown;
    form.categoryId = detail.categoryId;
    form.tagIds = detail.tagIds;
    form.difficulty = detail.difficulty;
    form.readTimeMinutes = detail.readTimeMinutes;
    form.coverImage = detail.coverImage || coverOptions[0];
    form.coverIcon = detail.coverIcon || "default";
    form.learningPoints = detail.learningPoints.length ? [...detail.learningPoints] : [""];
    form.suitableFor = detail.suitableFor.length ? [...detail.suitableFor] : [""];
    form.promptBlocks = detail.promptBlocks.length ? [...detail.promptBlocks] : [{ title: "", description: "", content: "", sortOrder: 1 }];
    form.seoTitle = detail.seoTitle || "";
    form.seoDescription = detail.seoDescription || "";
    form.isFeatured = detail.isFeatured;
    form.isBeginner = detail.isBeginner;
    form.status = detail.status;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载教程详情失败");
  } finally {
    loading.value = false;
  }
}

async function save(statusOverride?: TutorialPayload["status"]) {
  saving.value = true;
  try {
    const payload = buildPayload(statusOverride);
    const validationError = validatePayload(payload, statusOverride === "published");
    if (validationError) {
      message.error(validationError);
      return null;
    }
    const detail = isEdit.value && tutorialId.value
      ? await updateAdminTutorial(tutorialId.value, payload)
      : await createAdminTutorial(payload);

    if (statusOverride === "published") {
      await publishAdminTutorial(detail.id);
    }

    message.success(statusOverride === "published" ? "教程已发布" : "教程已保存");
    if (!isEdit.value) {
      router.replace(`/tutorials/${detail.id}/edit`);
    } else {
      await loadDetail();
    }
    return detail.id;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "保存失败");
    return null;
  } finally {
    saving.value = false;
  }
}

async function saveAndPreview() {
  const id = await save(form.status);
  if (id) {
    router.push(`/tutorials/${id}/preview`);
  }
}

onMounted(async () => {
  await loadOptions();
  await loadDetail();
});
</script>

<template>
  <div class="editor-shell">
    <div class="editor-topbar page-card">
      <div>
        <div class="editor-title">{{ isEdit ? "编辑教程" : "新增教程" }}</div>
        <div class="editor-subtitle">基础信息、内容编辑、Prompt、SEO 和发布设置</div>
      </div>
      <a-space>
        <a-button @click="router.push('/tutorials')">取消</a-button>
        <a-button :loading="saving" @click="save('draft')">保存草稿</a-button>
        <a-button :loading="saving" @click="saveAndPreview">保存并预览</a-button>
        <a-button type="primary" :loading="saving" @click="save('published')">发布</a-button>
      </a-space>
    </div>

    <div class="editor-grid">
      <aside class="page-card editor-anchor">
        <div class="anchor-title">编辑区域</div>
        <a-anchor :items="[
          { key: 'base', href: '#base', title: '基础信息' },
          { key: 'content', href: '#content', title: '内容编辑' },
          { key: 'prompt', href: '#prompt', title: '可复制 Prompt' },
          { key: 'seo', href: '#seo', title: 'SEO 设置' },
          { key: 'publish', href: '#publish', title: '发布设置' }
        ]" />
      </aside>

      <div class="editor-main">
        <a-spin :spinning="loading">
          <section id="base" class="page-card form-section">
            <h2>基础信息</h2>
            <div class="form-grid two-col">
              <a-form-item label="标题" required>
                <a-input v-model:value="form.title" show-count :maxlength="100" />
              </a-form-item>
              <a-form-item label="Slug" required>
                <div class="slug-row">
                  <a-input v-model:value="form.slug" />
                  <a-button @click="generateSlug">自动生成</a-button>
                </div>
              </a-form-item>
            </div>

            <a-form-item label="摘要" required>
              <a-textarea v-model:value="form.summary" :rows="4" show-count :maxlength="200" />
            </a-form-item>

            <div class="form-grid two-col">
              <a-form-item label="分类" required>
                <a-select
                  v-model:value="form.categoryId"
                  :options="categories.map((item) => ({ label: item.name, value: item.id }))"
                />
              </a-form-item>
              <a-form-item label="标签">
                <a-select
                  v-model:value="form.tagIds"
                  mode="multiple"
                  :options="tags.map((item) => ({ label: item.name, value: item.id }))"
                />
              </a-form-item>
            </div>

            <div class="form-grid three-col">
              <a-form-item label="难度">
                <a-select v-model:value="form.difficulty" :options="difficultyOptions" />
              </a-form-item>
              <a-form-item label="预计阅读时间">
                <a-input-number v-model:value="form.readTimeMinutes" :min="1" style="width: 100%" />
              </a-form-item>
              <a-form-item label="封面图">
                <a-select v-model:value="form.coverImage" :options="coverOptions.map((item) => ({ label: item.split('/').pop(), value: item }))" />
              </a-form-item>
            </div>
          </section>

          <section id="content" class="page-card form-section">
            <h2>内容编辑</h2>
            <a-form-item label="正文 Markdown">
              <div class="markdown-editor-shell">
                <MdEditor
                  v-model="form.contentMarkdown"
                  language="zh-CN"
                  :toolbars="['bold', 'underline', 'italic', '-', 'title', 'strikeThrough', 'quote', 'unorderedList', 'orderedList', '-', 'link', 'image', 'table', 'code', 'codeRow', '-', 'preview', 'fullscreen']"
                />
              </div>
            </a-form-item>

            <div class="form-grid two-col">
              <div>
                <div class="subsection-head">
                  <h3>你将学到</h3>
                  <a-button type="link" @click="addLine('learningPoints')">新增</a-button>
                </div>
                <div v-for="(_, index) in form.learningPoints" :key="`lp-${index}`" class="inline-list-row">
                  <a-input v-model:value="form.learningPoints[index]" />
                  <a-button danger @click="removeLine('learningPoints', index)">删除</a-button>
                </div>
              </div>
              <div>
                <div class="subsection-head">
                  <h3>适合人群</h3>
                  <a-button type="link" @click="addLine('suitableFor')">新增</a-button>
                </div>
                <div v-for="(_, index) in form.suitableFor" :key="`sf-${index}`" class="inline-list-row">
                  <a-input v-model:value="form.suitableFor[index]" />
                  <a-button danger @click="removeLine('suitableFor', index)">删除</a-button>
                </div>
              </div>
            </div>
          </section>

          <section id="prompt" class="page-card form-section">
            <div class="subsection-head">
              <h2>可复制 Prompt</h2>
              <a-button type="primary" ghost @click="addPromptBlock">新增 Prompt</a-button>
            </div>
            <div v-for="(block, index) in form.promptBlocks" :key="`pb-${index}`" class="prompt-block">
              <div class="form-grid two-col">
                <a-form-item label="Prompt 标题">
                  <a-input v-model:value="block.title" />
                </a-form-item>
                <a-form-item label="Prompt 描述">
                  <a-input v-model:value="block.description" />
                </a-form-item>
              </div>
              <a-form-item label="Prompt 内容">
                <a-textarea v-model:value="block.content" :rows="6" />
              </a-form-item>
              <div class="prompt-footer">
                <div class="prompt-actions">
                  <a-button size="small" :disabled="index === 0" @click="movePromptBlock(index, -1)">上移</a-button>
                  <a-button size="small" :disabled="index === form.promptBlocks.length - 1" @click="movePromptBlock(index, 1)">下移</a-button>
                  <a-input-number v-model:value="block.sortOrder" :min="1" />
                </div>
                <a-button danger @click="removePromptBlock(index)">删除这个 Prompt</a-button>
              </div>
            </div>
          </section>

          <section id="seo" class="page-card form-section">
            <h2>SEO 设置</h2>
            <a-form-item label="SEO 标题">
              <a-input v-model:value="form.seoTitle" />
            </a-form-item>
            <a-form-item label="SEO 描述">
              <a-textarea v-model:value="form.seoDescription" :rows="4" />
            </a-form-item>
            <div class="seo-preview-card">
              <div class="seo-preview-path">aiskill.com{{ seoPreviewPath }}</div>
              <div class="seo-preview-title">{{ seoPreviewTitle }}</div>
              <div class="seo-preview-desc">{{ seoPreviewDescription }}</div>
            </div>
          </section>

          <section id="publish" class="page-card form-section">
            <h2>发布设置</h2>
            <div class="form-grid three-col">
              <a-form-item label="状态">
                <a-select v-model:value="form.status" :options="statusOptions" />
              </a-form-item>
              <a-form-item label="是否推荐">
                <a-switch v-model:checked="form.isFeatured" />
              </a-form-item>
              <a-form-item label="新手友好">
                <a-switch v-model:checked="form.isBeginner" />
              </a-form-item>
            </div>
            <div class="publish-meta">发布时间：{{ isEdit && form.status === "published" ? "已发布，实际时间以后台记录为准" : "未发布" }}</div>
            <div class="publish-note">发布前会校验标题、Slug、摘要、分类、正文和阅读时间。</div>
          </section>
        </a-spin>
      </div>
    </div>
  </div>
</template>

<style scoped>
.editor-shell {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.editor-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
}

.editor-title {
  font-size: 24px;
  font-weight: 700;
}

.editor-subtitle {
  margin-top: 6px;
  color: #64748b;
}

.editor-grid {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 20px;
}

.editor-anchor {
  position: sticky;
  top: 20px;
  height: fit-content;
  padding: 20px;
}

.anchor-title {
  margin-bottom: 14px;
  font-size: 16px;
  font-weight: 700;
}

.editor-main {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-section {
  padding: 24px;
}

.markdown-editor-shell {
  overflow: hidden;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
}

.form-grid {
  display: grid;
  gap: 16px;
}

.two-col {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.three-col {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.slug-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
}

.subsection-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.inline-list-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  margin-bottom: 10px;
}

.prompt-block {
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 18px;
  background: #f8fafc;
}

.prompt-block + .prompt-block {
  margin-top: 16px;
}

.prompt-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.prompt-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.seo-preview-card {
  margin-top: 16px;
  padding: 18px 20px;
  border: 1px solid rgba(226, 232, 240, 0.92);
  border-radius: 16px;
  background: #fafcff;
}

.seo-preview-path {
  color: #16a34a;
  font-size: 13px;
}

.seo-preview-title {
  margin-top: 8px;
  color: #1d4ed8;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
}

.seo-preview-desc {
  margin-top: 8px;
  color: #475569;
  line-height: 1.8;
}

.publish-meta {
  margin-bottom: 8px;
  color: #475569;
  font-size: 13px;
}

.publish-note {
  color: #64748b;
  font-size: 13px;
}
</style>
