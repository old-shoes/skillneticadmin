<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { message, Modal } from "ant-design-vue";

import { deleteAdminSkill, getAdminSkillDetail, getAdminSkills } from "@/api";
import { adminRoleOptions, loadAdminRole, saveAdminRole } from "@/api/admin/admin-role";
import type { AdminRole, AdminSkillDetail, AdminSkillListItem } from "@/types";

const currentRole = ref<AdminRole>(loadAdminRole());
const loading = ref(false);
const detailLoading = ref(false);
const detailOpen = ref(false);
const deleting = ref(false);
const items = ref<AdminSkillListItem[]>([]);
const selected = ref<AdminSkillDetail | null>(null);
const selectedId = ref("");
const pagination = reactive({
  page: 1,
  pageSize: 12,
  total: 0,
});

const filters = reactive({
  q: "",
  status: undefined as string | undefined,
  isFeatured: undefined as boolean | undefined,
  isHot: undefined as boolean | undefined,
});

const statusOptions = [
  { label: "全部状态", value: undefined },
  { label: "草稿", value: "draft" },
  { label: "已发布", value: "published" },
  { label: "已下架", value: "offline" },
  { label: "已删除", value: "deleted" },
];

const booleanOptions = [
  { label: "全部", value: undefined },
  { label: "是", value: true },
  { label: "否", value: false },
];

const statSummary = computed(() => {
  const total = items.value.length;
  const featured = items.value.filter((item) => item.is_featured).length;
  const hot = items.value.filter((item) => item.is_hot).length;
  const published = items.value.filter((item) => item.status === "published").length;
  return [
    { label: "当前页 Skill", value: total },
    { label: "推荐 Skill", value: featured },
    { label: "热门 Skill", value: hot },
    { label: "已发布", value: published },
  ];
});

function formatDate(value?: string | null) {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleString("zh-CN");
}

async function loadItems() {
  loading.value = true;
  try {
    const response = await getAdminSkills(
      {
        q: filters.q || undefined,
        status: filters.status,
        isFeatured: filters.isFeatured,
        isHot: filters.isHot,
        page: pagination.page,
        pageSize: pagination.pageSize,
      },
      currentRole.value,
    );
    items.value = response.items;
    pagination.total = response.total;
    if (selectedId.value && !items.value.some((item) => item.id === selectedId.value)) {
      selected.value = null;
      selectedId.value = "";
    }
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载 Skill 列表失败");
  } finally {
    loading.value = false;
  }
}

async function openDetail(item: AdminSkillListItem) {
  selectedId.value = item.id;
  detailOpen.value = true;
  detailLoading.value = true;
  try {
    selected.value = await getAdminSkillDetail(item.id, currentRole.value);
  } catch (error) {
    detailOpen.value = false;
    message.error(error instanceof Error ? error.message : "加载 Skill 详情失败");
  } finally {
    detailLoading.value = false;
  }
}

function closeDetail() {
  detailOpen.value = false;
}

function confirmDelete(item: { id: string; title: string }) {
  Modal.confirm({
    title: "删除 Skill",
    content: `确认删除「${item.title}」？删除后将从 Skill 库中隐藏。`,
    okText: "确认删除",
    okButtonProps: {
      danger: true,
      loading: deleting.value,
    },
    async onOk() {
      deleting.value = true;
      try {
        await deleteAdminSkill(item.id, currentRole.value);
        if (selectedId.value === item.id) {
          selected.value = null;
          selectedId.value = "";
          detailOpen.value = false;
        }
        message.success("Skill 已删除");
        await loadItems();
      } catch (error) {
        message.error(error instanceof Error ? error.message : "删除 Skill 失败");
        throw error;
      } finally {
        deleting.value = false;
      }
    },
  });
}

function applyFilters() {
  pagination.page = 1;
  void loadItems();
}

function resetFilters() {
  filters.q = "";
  filters.status = undefined;
  filters.isFeatured = undefined;
  filters.isHot = undefined;
  pagination.page = 1;
  void loadItems();
}

watch(currentRole, async (value) => {
  saveAdminRole(value);
  selected.value = null;
  selectedId.value = "";
  await loadItems();
});

onMounted(() => {
  void loadItems();
});
</script>

<template>
  <div class="skill-library-page">
    <div class="page-card page-section">
      <div class="page-head">
        <div>
          <div class="page-title">Skill 库管理</div>
          <div class="page-desc">查看 Skill 当前发布状态、推荐位、热门位和分类归属。</div>
        </div>
        <a-select v-model:value="currentRole" :options="adminRoleOptions" style="width: 220px" />
      </div>

      <div class="filters-grid skill-filter-grid">
        <a-input v-model:value="filters.q" allow-clear placeholder="搜索标题或摘要" />
        <a-select v-model:value="filters.status" allow-clear placeholder="状态" :options="statusOptions" />
        <a-select v-model:value="filters.isFeatured" allow-clear placeholder="推荐" :options="booleanOptions" />
        <a-select v-model:value="filters.isHot" allow-clear placeholder="热门" :options="booleanOptions" />
        <div class="filter-actions">
          <a-button type="primary" @click="applyFilters">筛选</a-button>
          <a-button @click="resetFilters">重置</a-button>
        </div>
      </div>

      <div class="stats-row">
        <div v-for="item in statSummary" :key="item.label" class="mini-stat">
          <div class="mini-stat-label">{{ item.label }}</div>
          <div class="mini-stat-value">{{ item.value }}</div>
        </div>
      </div>
    </div>

    <section class="page-card page-section list-panel">
      <a-table :loading="loading" :data-source="items" row-key="id" :pagination="false">
        <a-table-column title="标题" key="title" :width="280">
          <template #default="{ record }: { record: AdminSkillListItem }">
            <button type="button" class="link-button" @click="openDetail(record)">{{ record.title }}</button>
          </template>
        </a-table-column>
        <a-table-column title="分类" data-index="category_name" :width="140" />
        <a-table-column title="状态" key="status" :width="110">
          <template #default="{ record }: { record: AdminSkillListItem }">
            <a-tag :color="record.status === 'published' ? 'green' : record.status === 'offline' ? 'orange' : 'default'">
              {{ record.status }}
            </a-tag>
          </template>
        </a-table-column>
        <a-table-column title="推荐" key="featured" :width="90">
          <template #default="{ record }: { record: AdminSkillListItem }">
            {{ record.is_featured ? "是" : "否" }}
          </template>
        </a-table-column>
        <a-table-column title="热门" key="hot" :width="90">
          <template #default="{ record }: { record: AdminSkillListItem }">
            {{ record.is_hot ? "是" : "否" }}
          </template>
        </a-table-column>
        <a-table-column title="收藏" data-index="favorite_count" :width="90" />
        <a-table-column title="浏览" data-index="view_count" :width="90" />
        <a-table-column title="更新时间" key="updated_at" :width="180">
          <template #default="{ record }: { record: AdminSkillListItem }">
            {{ formatDate(record.updated_at) }}
          </template>
        </a-table-column>
        <a-table-column title="操作" key="actions" :width="120">
          <template #default="{ record }: { record: AdminSkillListItem }">
            <div class="table-actions">
              <a-button type="link" size="small" @click="openDetail(record)">详情</a-button>
              <a-button type="link" size="small" danger @click="confirmDelete(record)">删除</a-button>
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

    <a-modal
      :open="detailOpen"
      :title="selected?.title || 'Skill 详情'"
      :footer="null"
      :width="840"
      @cancel="closeDetail"
    >
      <a-spin :spinning="detailLoading">
        <div v-if="selected" class="detail-stack">
          <div>
            <div class="detail-subtitle">{{ selected.slug }}</div>
          </div>
          <div class="tag-row">
            <a-tag :color="selected.status === 'published' ? 'green' : 'default'">{{ selected.status }}</a-tag>
            <a-tag v-if="selected.is_featured" color="blue">推荐</a-tag>
            <a-tag v-if="selected.is_hot" color="gold">热门</a-tag>
          </div>
          <dl class="detail-grid">
            <div><dt>分类</dt><dd>{{ selected.category_name || "-" }}</dd></div>
            <div><dt>难度</dt><dd>{{ selected.difficulty }}</dd></div>
            <div><dt>类型</dt><dd>{{ selected.type }}</dd></div>
            <div><dt>用途</dt><dd>{{ selected.use_case || "-" }}</dd></div>
            <div><dt>收藏</dt><dd>{{ selected.favorite_count }}</dd></div>
            <div><dt>浏览</dt><dd>{{ selected.view_count }}</dd></div>
            <div><dt>发布时间</dt><dd>{{ formatDate(selected.published_at) }}</dd></div>
            <div><dt>更新时间</dt><dd>{{ formatDate(selected.updated_at) }}</dd></div>
          </dl>
          <div>
            <div class="detail-label">摘要</div>
            <div class="detail-block">{{ selected.summary || "-" }}</div>
          </div>
          <div>
            <div class="detail-label">搜索关键词</div>
            <div class="detail-block">{{ selected.search_keywords || "-" }}</div>
          </div>
          <div>
            <div class="detail-label">推荐模型</div>
            <div class="detail-block">{{ selected.recommended_models?.join(" / ") || "-" }}</div>
          </div>
          <div class="detail-actions">
            <a-button danger :loading="deleting" @click="confirmDelete({ id: selected.id, title: selected.title })">删除 Skill</a-button>
          </div>
        </div>
      </a-spin>
    </a-modal>
  </div>
</template>

<style scoped>
.skill-library-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.skill-filter-grid {
  grid-template-columns: 1.2fr 180px 160px 160px auto;
  margin-top: 20px;
}

.filter-actions {
  display: flex;
  gap: 12px;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.mini-stat {
  padding: 14px 16px;
  border-radius: 16px;
  background: #f8fafc;
}

.mini-stat-label {
  font-size: 12px;
  color: #64748b;
}

.mini-stat-value {
  margin-top: 6px;
  font-size: 24px;
  font-weight: 700;
}

.link-button {
  padding: 0;
  border: 0;
  background: transparent;
  color: #1d4ed8;
  cursor: pointer;
}

.table-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.detail-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.detail-title {
  font-size: 22px;
  font-weight: 700;
}

.detail-subtitle {
  margin-top: 6px;
  color: #64748b;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 20px;
  margin: 0;
}

.detail-grid dt {
  color: #64748b;
  font-size: 12px;
}

.detail-grid dd {
  margin: 6px 0 0;
  color: #0f172a;
  font-weight: 600;
}

.detail-label {
  margin-bottom: 8px;
  color: #64748b;
  font-size: 12px;
}

.detail-block {
  padding: 14px 16px;
  border-radius: 14px;
  background: #f8fafc;
  color: #334155;
  white-space: pre-wrap;
}

.detail-actions {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 1280px) {
  .stats-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
