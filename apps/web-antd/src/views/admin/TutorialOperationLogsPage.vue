<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { message } from "ant-design-vue";
import { getTutorialOperationLogs } from "@/api";
import type { OperationLogItem } from "@/types";

const loading = ref(false);
const items = ref<OperationLogItem[]>([]);
const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
});

const filters = reactive({
  module: undefined as string | undefined,
  action: "",
});

const moduleOptions = [
  { label: "全部模块", value: "" },
  { label: "教程", value: "tutorial" },
  { label: "分类", value: "tutorial_category" },
  { label: "标签", value: "tutorial_tag" },
  { label: "学习路径", value: "learning_path" },
];

async function loadItems() {
  loading.value = true;
  try {
    const response = await getTutorialOperationLogs({
      module: filters.module || undefined,
      action: filters.action || undefined,
      page: pagination.page,
      pageSize: pagination.pageSize,
    });
    items.value = response.list;
    pagination.total = response.pagination.total;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载操作日志失败");
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  pagination.page = 1;
  void loadItems();
}

function resetFilters() {
  filters.module = undefined;
  filters.action = "";
  pagination.page = 1;
  void loadItems();
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("zh-CN");
}

function formatPayload(value?: Record<string, unknown> | null) {
  if (!value) return "-";
  return JSON.stringify(value);
}

onMounted(() => {
  void loadItems();
});
</script>

<template>
  <div class="page-card page-section">
    <div class="page-head">
      <div>
        <div class="page-title">操作日志</div>
        <div class="page-desc">查看教程后台的新增、编辑、发布、删除等操作记录。</div>
      </div>
    </div>

    <div class="filters-grid">
      <a-select v-model:value="filters.module" allow-clear placeholder="全部模块" :options="moduleOptions" />
      <a-input v-model:value="filters.action" allow-clear placeholder="按 action 筛选" />
      <div class="filter-actions">
        <a-button type="primary" @click="applyFilters">筛选</a-button>
        <a-button @click="resetFilters">重置</a-button>
      </div>
    </div>

    <a-table :loading="loading" :data-source="items" :pagination="false" row-key="id">
      <a-table-column title="时间" key="createdAt" :width="180">
        <template #default="{ record }: { record: OperationLogItem }">
          {{ formatDate(record.createdAt) }}
        </template>
      </a-table-column>
      <a-table-column title="操作人" key="operatorName" :width="120">
        <template #default="{ record }: { record: OperationLogItem }">
          {{ record.operatorName || "-" }}
        </template>
      </a-table-column>
      <a-table-column title="模块" data-index="module" :width="160" />
      <a-table-column title="动作" data-index="action" :width="220" />
      <a-table-column title="对象标题" key="targetTitle" :width="220">
        <template #default="{ record }: { record: OperationLogItem }">
          {{ record.targetTitle || "-" }}
        </template>
      </a-table-column>
      <a-table-column title="变更前" key="beforeData">
        <template #default="{ record }: { record: OperationLogItem }">
          <div class="json-cell">{{ formatPayload(record.beforeData) }}</div>
        </template>
      </a-table-column>
      <a-table-column title="变更后" key="afterData">
        <template #default="{ record }: { record: OperationLogItem }">
          <div class="json-cell">{{ formatPayload(record.afterData) }}</div>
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
  grid-template-columns: 220px 1fr auto;
  gap: 12px;
  margin-top: 24px;
  margin-bottom: 20px;
}

.filter-actions {
  display: flex;
  gap: 12px;
}

.json-cell {
  max-width: 320px;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
  color: #475569;
}

.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20px;
}
</style>
