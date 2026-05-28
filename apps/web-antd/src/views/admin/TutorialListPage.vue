<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { Modal, message } from "ant-design-vue";
import {
  createAdminTutorial,
  deleteAdminTutorial,
  getAdminTutorialDetail,
  getAdminTutorials,
  getTutorialCategories,
  getTutorialTags,
  offlineAdminTutorial,
  publishAdminTutorial,
  updateAdminTutorial,
} from "@/api";
import {
  difficultyOptions,
  statusOptions,
  type TutorialCategory,
  type TutorialDetail,
  type TutorialListItem,
  type TutorialListQuery,
  type TutorialPayload,
  type TutorialTagListItem,
} from "@/types";

const router = useRouter();
const loading = ref(false);
const categories = ref<TutorialCategory[]>([]);
const tags = ref<TutorialTagListItem[]>([]);
const items = ref<TutorialListItem[]>([]);
const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
});

const filters = reactive<TutorialListQuery>({
  q: "",
  categoryId: undefined,
  tagId: undefined,
  status: undefined,
  difficulty: undefined,
  isFeatured: undefined,
  publishedFrom: undefined,
  publishedTo: undefined,
  page: 1,
  pageSize: 10,
});

const categoryOptions = computed(() =>
  categories.value.map((item) => ({
    label: item.name,
    value: item.id,
  }))
);

const tagOptions = computed(() =>
  tags.value.map((item) => ({
    label: item.name,
    value: item.id,
  }))
);

async function loadBaseData() {
  const [categoryRows, tagRows] = await Promise.all([getTutorialCategories(), getTutorialTags()]);
  categories.value = categoryRows;
  tags.value = tagRows;
}

async function loadTutorials() {
  loading.value = true;
  try {
    const response = await getAdminTutorials({
      ...filters,
      page: pagination.page,
      pageSize: pagination.pageSize,
    });
    items.value = response.list;
    pagination.total = response.pagination.total;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载教程失败");
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  pagination.page = 1;
  void loadTutorials();
}

function resetFilters() {
  filters.q = "";
  filters.categoryId = undefined;
  filters.tagId = undefined;
  filters.status = undefined;
  filters.difficulty = undefined;
  filters.isFeatured = undefined;
  filters.publishedFrom = undefined;
  filters.publishedTo = undefined;
  pagination.page = 1;
  void loadTutorials();
}

function statusLabel(status: TutorialListItem["status"]) {
  return statusOptions.find((item) => item.value === status)?.label || status;
}

function difficultyLabel(value: TutorialListItem["difficulty"]) {
  return difficultyOptions.find((item) => item.value === value)?.label || value;
}

function formatMetric(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : `${value}`;
}

function formatDate(value?: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("zh-CN");
}

function buildCopyPayload(detail: TutorialDetail): TutorialPayload {
  const slugSuffix = `copy-${Date.now()}`;
  return {
    title: `${detail.title} - 副本`,
    slug: `${detail.slug}-${slugSuffix}`,
    summary: detail.summary,
    contentMarkdown: detail.contentMarkdown,
    categoryId: detail.categoryId,
    tagIds: detail.tagIds,
    difficulty: detail.difficulty,
    readTimeMinutes: detail.readTimeMinutes,
    coverImage: detail.coverImage,
    coverIcon: detail.coverIcon,
    learningPoints: detail.learningPoints,
    suitableFor: detail.suitableFor,
    promptBlocks: detail.promptBlocks.map((item, index) => ({
      title: item.title,
      description: item.description || "",
      content: item.content,
      sortOrder: index + 1,
    })),
    seoTitle: detail.seoTitle,
    seoDescription: detail.seoDescription,
    isFeatured: detail.isFeatured,
    isBeginner: detail.isBeginner,
    status: "draft",
  };
}

async function togglePublish(item: TutorialListItem) {
  try {
    if (item.status === "published") {
      Modal.confirm({
        title: "确认下架这篇教程？",
        content: "下架后前台将不再展示这篇教程。",
        okButtonProps: { danger: true },
        async onOk() {
          await offlineAdminTutorial(item.id);
          message.success("教程已下架");
          await loadTutorials();
        },
      });
    } else {
      await publishAdminTutorial(item.id);
      message.success("教程已发布");
      await loadTutorials();
    }
  } catch (error) {
    message.error(error instanceof Error ? error.message : "操作失败");
  }
}

function confirmDelete(item: TutorialListItem) {
  Modal.confirm({
    title: "确认删除这篇教程？",
    content: "删除后会做软删除处理，前台不再展示。",
    okText: "删除",
    okButtonProps: { danger: true },
    cancelText: "取消",
    async onOk() {
      try {
        await deleteAdminTutorial(item.id);
        message.success("教程已删除");
        await loadTutorials();
      } catch (error) {
        message.error(error instanceof Error ? error.message : "删除失败");
      }
    },
  });
}

async function copyPublicLink(item: TutorialListItem) {
  try {
    await navigator.clipboard.writeText(`/tutorials/${item.slug}`);
    message.success("教程链接已复制");
  } catch (error) {
    message.error(error instanceof Error ? error.message : "复制链接失败");
  }
}

async function duplicateTutorial(item: TutorialListItem) {
  try {
    const detail = await getAdminTutorialDetail(item.id);
    const created = await createAdminTutorial(buildCopyPayload(detail));
    message.success("教程副本已创建");
    router.push(`/tutorials/${created.id}/edit`);
  } catch (error) {
    message.error(error instanceof Error ? error.message : "复制教程失败");
  }
}

async function toggleFeatured(item: TutorialListItem, checked: boolean) {
  try {
    const detail = await getAdminTutorialDetail(item.id);
    await updateAdminTutorial(item.id, {
      title: detail.title,
      slug: detail.slug,
      summary: detail.summary,
      contentMarkdown: detail.contentMarkdown,
      categoryId: detail.categoryId,
      tagIds: detail.tagIds,
      difficulty: detail.difficulty,
      readTimeMinutes: detail.readTimeMinutes,
      coverImage: detail.coverImage,
      coverIcon: detail.coverIcon,
      learningPoints: detail.learningPoints,
      suitableFor: detail.suitableFor,
      promptBlocks: detail.promptBlocks.map((block, index) => ({
        title: block.title,
        description: block.description || "",
        content: block.content,
        sortOrder: index + 1,
      })),
      seoTitle: detail.seoTitle,
      seoDescription: detail.seoDescription,
      isFeatured: checked,
      isBeginner: detail.isBeginner,
      status: detail.status,
    });
    message.success(checked ? "已设为推荐教程" : "已取消推荐");
    await loadTutorials();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "推荐状态更新失败");
  }
}

onMounted(async () => {
  await loadBaseData();
  await loadTutorials();
});
</script>

<template>
  <div class="page-card page-section">
    <div class="page-head">
      <div>
        <div class="page-title">教程列表</div>
        <div class="page-desc">管理所有教程内容，支持发布、下架、编辑和删除。</div>
      </div>
      <a-button type="primary" size="large" @click="router.push('/tutorials/create')">新增教程</a-button>
    </div>

    <div class="filters-grid">
      <a-input v-model:value="filters.q" allow-clear placeholder="搜索标题、摘要或 slug" />
      <a-select v-model:value="filters.categoryId" allow-clear placeholder="全部分类" :options="categoryOptions" />
      <a-select v-model:value="filters.tagId" allow-clear placeholder="全部标签" :options="tagOptions" />
      <a-select v-model:value="filters.status" allow-clear placeholder="全部状态" :options="statusOptions" />
      <a-select v-model:value="filters.difficulty" allow-clear placeholder="全部难度" :options="difficultyOptions" />
      <a-date-picker v-model:value="filters.publishedFrom" value-format="YYYY-MM-DD" placeholder="发布时间开始" />
      <a-date-picker v-model:value="filters.publishedTo" value-format="YYYY-MM-DD" placeholder="发布时间结束" />
      <a-select
        v-model:value="filters.isFeatured"
        allow-clear
        placeholder="是否推荐"
        :options="[
          { label: '推荐教程', value: true },
          { label: '非推荐教程', value: false }
        ]"
      />
      <div class="filter-actions">
        <a-button type="primary" @click="applyFilters">筛选</a-button>
        <a-button @click="resetFilters">重置</a-button>
      </div>
    </div>

    <a-table
      :loading="loading"
      :data-source="items"
      :pagination="false"
      row-key="id"
      class="tutorial-table"
      :scroll="{ x: 1500 }"
    >
      <a-table-column title="ID" key="id" :width="220">
        <template #default="{ record }: { record: TutorialListItem }">
          <span class="id-cell">{{ record.id }}</span>
        </template>
      </a-table-column>
      <a-table-column title="标题" key="title">
        <template #default="{ record }: { record: TutorialListItem }">
          <div class="title-cell">
            <img v-if="record.coverImage" :src="record.coverImage" :alt="record.title" class="cover-thumb" />
            <div class="title-content">
              <div class="title-main">{{ record.title }}</div>
              <div class="title-sub">{{ record.slug }}</div>
            </div>
          </div>
        </template>
      </a-table-column>
      <a-table-column title="分类" key="category">
        <template #default="{ record }: { record: TutorialListItem }">
          {{ record.category?.name || "-" }}
        </template>
      </a-table-column>
      <a-table-column title="标签" key="tags">
        <template #default="{ record }: { record: TutorialListItem }">
          <a-space wrap>
            <a-tag v-for="tag in record.tags" :key="tag.id" color="blue">{{ tag.name }}</a-tag>
          </a-space>
        </template>
      </a-table-column>
      <a-table-column title="难度" key="difficulty">
        <template #default="{ record }: { record: TutorialListItem }">
          {{ difficultyLabel(record.difficulty) }}
        </template>
      </a-table-column>
      <a-table-column title="阅读时间" data-index="readTimeMinutes" key="readTimeMinutes">
        <template #default="{ record }: { record: TutorialListItem }">
          {{ record.readTimeMinutes }} 分钟
        </template>
      </a-table-column>
      <a-table-column title="阅读量" key="viewCount">
        <template #default="{ record }: { record: TutorialListItem }">
          {{ formatMetric(record.viewCount) }}
        </template>
      </a-table-column>
      <a-table-column title="收藏数" key="favoriteCount">
        <template #default="{ record }: { record: TutorialListItem }">
          {{ formatMetric(record.favoriteCount) }}
        </template>
      </a-table-column>
      <a-table-column title="状态" key="status">
        <template #default="{ record }: { record: TutorialListItem }">
          <a-tag :color="record.status === 'published' ? 'green' : record.status === 'offline' ? 'default' : 'orange'">
            {{ statusLabel(record.status) }}
          </a-tag>
        </template>
      </a-table-column>
      <a-table-column title="推荐" key="isFeatured">
        <template #default="{ record }: { record: TutorialListItem }">
          <a-switch :checked="record.isFeatured" @change="(checked: boolean) => toggleFeatured(record, checked)" />
        </template>
      </a-table-column>
      <a-table-column title="发布时间" key="publishedAt" :width="120">
        <template #default="{ record }: { record: TutorialListItem }">
          {{ formatDate(record.publishedAt) }}
        </template>
      </a-table-column>
      <a-table-column title="更新时间" key="updatedAt">
        <template #default="{ record }: { record: TutorialListItem }">
          {{ formatDate(record.updatedAt) }}
        </template>
      </a-table-column>
      <a-table-column title="操作" key="actions" :width="260">
        <template #default="{ record }: { record: TutorialListItem }">
          <a-space wrap>
            <a-button type="link" @click="router.push(`/tutorials/${record.id}/edit`)">编辑</a-button>
            <a-button type="link" @click="router.push(`/tutorials/${record.id}/preview`)">预览</a-button>
            <a-button type="link" @click="togglePublish(record)">
              {{ record.status === "published" ? "下架" : "发布" }}
            </a-button>
            <a-dropdown>
              <a-button type="link">更多</a-button>
              <template #overlay>
                <a-menu>
                  <a-menu-item @click="copyPublicLink(record)">复制链接</a-menu-item>
                  <a-menu-item @click="duplicateTutorial(record)">复制教程</a-menu-item>
                  <a-menu-item danger @click="confirmDelete(record)">删除</a-menu-item>
                </a-menu>
              </template>
            </a-dropdown>
          </a-space>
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
        @change="loadTutorials"
        @show-size-change="loadTutorials"
      />
    </div>
  </div>
</template>

<style scoped>
.filters-grid {
  display: grid;
  grid-template-columns: repeat(9, minmax(0, 1fr));
  gap: 12px;
  margin-top: 24px;
  margin-bottom: 20px;
}

.filter-actions {
  display: flex;
  gap: 12px;
}

.title-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.cover-thumb {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  object-fit: cover;
  background: #eff6ff;
}

.title-main {
  max-width: 280px;
  font-weight: 600;
  color: #0f172a;
}

.id-cell {
  color: #64748b;
  font-size: 12px;
}

.title-sub {
  margin-top: 4px;
  font-size: 12px;
  color: #94a3b8;
}

.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20px;
}
</style>
