<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";

import { getAdminOperationLogs } from "@/api";
import { adminRoleOptions, loadAdminRole, saveAdminRole } from "@/api/admin/admin-role";
import type { AdminOperationLogItem, AdminRole } from "@/types";

const currentRole = ref<AdminRole>(loadAdminRole());
const loading = ref(false);
const items = ref<AdminOperationLogItem[]>([]);
const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
});

const filters = reactive({
  action: "",
  targetType: "",
});

function formatDate(value: string) {
  return new Date(value).toLocaleString("zh-CN");
}

function formatJson(value?: Record<string, unknown> | null) {
  if (!value) {
    return "-";
  }
  return JSON.stringify(value, null, 2);
}

async function loadItems() {
  loading.value = true;
  try {
    const response = await getAdminOperationLogs(
      {
        action: filters.action || undefined,
        targetType: filters.targetType || undefined,
        page: pagination.page,
        pageSize: pagination.pageSize,
      },
      currentRole.value,
    );
    items.value = response.items;
    pagination.total = response.total;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载后台操作日志失败");
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  pagination.page = 1;
  void loadItems();
}

function resetFilters() {
  filters.action = "";
  filters.targetType = "";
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
        <div class="page-title">后台操作日志</div>
        <div class="page-desc">展示当前后台系统已经记录的行为轨迹。</div>
      </div>
      <a-select v-model:value="currentRole" :options="adminRoleOptions" style="width: 220px" />
    </div>

    <div class="filters-grid">
      <a-input v-model:value="filters.action" allow-clear placeholder="按 action 筛选" />
      <a-input v-model:value="filters.targetType" allow-clear placeholder="按 target_type 筛选" />
      <div class="filter-actions">
        <a-button type="primary" @click="applyFilters">筛选</a-button>
        <a-button @click="resetFilters">重置</a-button>
      </div>
    </div>

    <a-table :loading="loading" :data-source="items" :pagination="false" row-key="id">
      <a-table-column title="时间" key="created_at" :width="180">
        <template #default="{ record }: { record: AdminOperationLogItem }">
          {{ formatDate(record.created_at) }}
        </template>
      </a-table-column>
      <a-table-column title="操作人" key="admin_nickname" :width="160">
        <template #default="{ record }: { record: AdminOperationLogItem }">
          {{ record.admin_nickname || record.admin_username || "-" }}
        </template>
      </a-table-column>
      <a-table-column title="动作" data-index="action" :width="180" />
      <a-table-column title="对象类型" data-index="target_type" :width="140" />
      <a-table-column title="对象标题" key="target_title" :width="220">
        <template #default="{ record }: { record: AdminOperationLogItem }">
          {{ record.detail?.targetTitle || "-" }}
        </template>
      </a-table-column>
      <a-table-column title="变更前" key="before_data">
        <template #default="{ record }: { record: AdminOperationLogItem }">
          <div class="json-cell">{{ formatJson(record.detail?.beforeData || null) }}</div>
        </template>
      </a-table-column>
      <a-table-column title="变更后" key="after_data">
        <template #default="{ record }: { record: AdminOperationLogItem }">
          <div class="json-cell">{{ formatJson(record.detail?.afterData || null) }}</div>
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
  grid-template-columns: 240px 240px auto;
  gap: 12px;
  margin: 24px 0 20px;
}

.filter-actions {
  display: flex;
  gap: 12px;
}

.json-cell {
  max-width: 320px;
  white-space: pre-wrap;
  word-break: break-word;
  color: #475569;
  font-size: 12px;
}

.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20px;
}
</style>
