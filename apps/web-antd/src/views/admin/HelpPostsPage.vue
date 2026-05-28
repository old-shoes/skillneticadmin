<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";

import { getAdminHelpPostDetail, getAdminHelpPosts } from "@/api";
import { adminRoleOptions, loadAdminRole, saveAdminRole } from "@/api/admin/admin-role";
import type { AdminHelpPostDetail, AdminHelpPostListItem, AdminRole } from "@/types";

const currentRole = ref<AdminRole>(loadAdminRole());
const loading = ref(false);
const detailLoading = ref(false);
const items = ref<AdminHelpPostListItem[]>([]);
const selected = ref<AdminHelpPostDetail | null>(null);

const pagination = reactive({
  page: 1,
  pageSize: 12,
  total: 0,
});

const filters = reactive({
  q: "",
  status: "",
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
    const response = await getAdminHelpPosts(
      {
        q: filters.q || undefined,
        status: filters.status || undefined,
        page: pagination.page,
        pageSize: pagination.pageSize,
      },
      currentRole.value,
    );
    items.value = response.items;
    pagination.total = response.total;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载求助帖失败");
  } finally {
    loading.value = false;
  }
}

async function openDetail(item: AdminHelpPostListItem) {
  detailLoading.value = true;
  try {
    selected.value = await getAdminHelpPostDetail(item.id, currentRole.value);
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载求助帖详情失败");
  } finally {
    detailLoading.value = false;
  }
}

function applyFilters() {
  pagination.page = 1;
  void loadItems();
}

function resetFilters() {
  filters.q = "";
  filters.status = "";
  pagination.page = 1;
  void loadItems();
}

watch(currentRole, async (value) => {
  saveAdminRole(value);
  selected.value = null;
  await loadItems();
});

onMounted(() => {
  void loadItems();
});
</script>

<template>
  <div class="help-posts-page">
    <div class="page-card page-section">
      <div class="page-head">
        <div>
          <div class="page-title">求助帖管理</div>
          <div class="page-desc">查看社区求助帖内容、状态和发帖用户信息。</div>
        </div>
        <a-select v-model:value="currentRole" :options="adminRoleOptions" style="width: 220px" />
      </div>

      <div class="filters-grid help-filter-grid">
        <a-input v-model:value="filters.q" allow-clear placeholder="搜索标题、正文、邮箱、昵称" />
        <a-input v-model:value="filters.status" allow-clear placeholder="按状态筛选" />
        <div class="filter-actions">
          <a-button type="primary" @click="applyFilters">筛选</a-button>
          <a-button @click="resetFilters">重置</a-button>
        </div>
      </div>
    </div>

    <div class="page-split">
      <section class="page-card page-section">
        <a-table :loading="loading" :data-source="items" :pagination="false" row-key="id">
          <a-table-column title="标题" key="title" :width="280">
            <template #default="{ record }: { record: AdminHelpPostListItem }">
              <button type="button" class="link-button" @click="openDetail(record)">{{ record.title }}</button>
            </template>
          </a-table-column>
          <a-table-column title="用户" key="user_nickname" :width="200">
            <template #default="{ record }: { record: AdminHelpPostListItem }">
              <div>{{ record.user_nickname || "-" }}</div>
              <div class="subline">{{ record.user_email || "-" }}</div>
            </template>
          </a-table-column>
          <a-table-column title="状态" data-index="status" :width="120" />
          <a-table-column title="积分" data-index="points_cost" :width="90" />
          <a-table-column title="回复" data-index="reply_count" :width="90" />
          <a-table-column title="浏览" data-index="view_count" :width="90" />
          <a-table-column title="更新时间" key="updated_at" :width="180">
            <template #default="{ record }: { record: AdminHelpPostListItem }">
              {{ formatDate(record.updated_at) }}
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

      <aside class="page-card page-section detail-panel">
        <div class="page-head">
          <div>
            <div class="page-title">求助帖详情</div>
            <div class="page-desc">只读查看原始帖子内容</div>
          </div>
        </div>

        <a-spin :spinning="detailLoading">
          <div v-if="!selected" class="empty-box">从左侧选择一条求助帖查看详情</div>
          <div v-else class="detail-stack">
            <div class="detail-title">{{ selected.title }}</div>
            <div class="detail-meta">{{ selected.user_nickname || "-" }} · {{ selected.user_email || "-" }}</div>
            <div class="detail-meta">创建于 {{ formatDate(selected.created_at) }}</div>
            <div class="content-box">{{ selected.content }}</div>
          </div>
        </a-spin>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.help-posts-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.help-filter-grid {
  grid-template-columns: 1.2fr 220px auto;
  margin-top: 20px;
}

.filter-actions {
  display: flex;
  gap: 12px;
}

.page-split {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(340px, 0.95fr);
  gap: 20px;
}

.link-button {
  padding: 0;
  border: 0;
  background: transparent;
  color: #1d4ed8;
  cursor: pointer;
}

.subline,
.detail-meta {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
}

.detail-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.detail-title {
  font-size: 22px;
  font-weight: 700;
}

.content-box {
  padding: 16px;
  border-radius: 16px;
  background: #f8fafc;
  white-space: pre-wrap;
  line-height: 1.7;
  color: #334155;
}

@media (max-width: 1280px) {
  .page-split {
    grid-template-columns: 1fr;
  }
}
</style>
