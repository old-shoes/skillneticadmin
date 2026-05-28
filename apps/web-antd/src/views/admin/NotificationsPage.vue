<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";

import { getAdminNotifications } from "@/api";
import { adminRoleOptions, loadAdminRole, saveAdminRole } from "@/api/admin/admin-role";
import type { AdminNotificationItem, AdminRole } from "@/types";

const currentRole = ref<AdminRole>(loadAdminRole());
const loading = ref(false);
const items = ref<AdminNotificationItem[]>([]);
const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
});

const filters = reactive({
  q: "",
  type: "",
  isRead: undefined as boolean | undefined,
});

const boolOptions = [
  { label: "全部", value: undefined },
  { label: "已读", value: true },
  { label: "未读", value: false },
];

function formatDate(value: string) {
  return new Date(value).toLocaleString("zh-CN");
}

async function loadItems() {
  loading.value = true;
  try {
    const response = await getAdminNotifications(
      {
        q: filters.q || undefined,
        type: filters.type || undefined,
        isRead: filters.isRead,
        page: pagination.page,
        pageSize: pagination.pageSize,
      },
      currentRole.value,
    );
    items.value = response.items;
    pagination.total = response.total;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载通知列表失败");
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  pagination.page = 1;
  void loadItems();
}

function resetFilters() {
  filters.q = "";
  filters.type = "";
  filters.isRead = undefined;
  pagination.page = 1;
  void loadItems();
}

watch(currentRole, async (value) => {
  saveAdminRole(value);
  await loadItems();
});

onMounted(() => {
  void loadItems();
});
</script>

<template>
  <div class="page-card page-section">
    <div class="page-head">
      <div>
        <div class="page-title">通知中心</div>
        <div class="page-desc">查看发送给用户的系统通知阅读情况。</div>
      </div>
      <a-select v-model:value="currentRole" :options="adminRoleOptions" style="width: 220px" />
    </div>

    <div class="filters-grid">
      <a-input v-model:value="filters.q" allow-clear placeholder="搜索标题、正文、邮箱、昵称" />
      <a-input v-model:value="filters.type" allow-clear placeholder="按通知类型筛选" />
      <a-select v-model:value="filters.isRead" allow-clear placeholder="是否已读" :options="boolOptions" />
      <div class="filter-actions">
        <a-button type="primary" @click="applyFilters">筛选</a-button>
        <a-button @click="resetFilters">重置</a-button>
      </div>
    </div>

    <a-table :loading="loading" :data-source="items" :pagination="false" row-key="id">
      <a-table-column title="时间" key="created_at" :width="180">
        <template #default="{ record }: { record: AdminNotificationItem }">
          {{ formatDate(record.created_at) }}
        </template>
      </a-table-column>
      <a-table-column title="用户" key="user_nickname" :width="220">
        <template #default="{ record }: { record: AdminNotificationItem }">
          <div>{{ record.user_nickname || "-" }}</div>
          <div class="subline">{{ record.user_email || "-" }}</div>
        </template>
      </a-table-column>
      <a-table-column title="类型" data-index="type" :width="140" />
      <a-table-column title="标题" data-index="title" :width="260" />
      <a-table-column title="内容" key="content">
        <template #default="{ record }: { record: AdminNotificationItem }">
          <div class="content-preview">{{ record.content || "-" }}</div>
        </template>
      </a-table-column>
      <a-table-column title="阅读状态" key="is_read" :width="100">
        <template #default="{ record }: { record: AdminNotificationItem }">
          <a-tag :color="record.is_read ? 'green' : 'orange'">{{ record.is_read ? "已读" : "未读" }}</a-tag>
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
  </div>
</template>

<style scoped>
.filters-grid {
  display: grid;
  grid-template-columns: 1.2fr 220px 180px auto;
  gap: 12px;
  margin: 24px 0 20px;
}

.filter-actions {
  display: flex;
  gap: 12px;
}

.subline {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
}

.content-preview {
  max-width: 360px;
  white-space: pre-wrap;
  word-break: break-word;
  color: #475569;
}

.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20px;
}
</style>
