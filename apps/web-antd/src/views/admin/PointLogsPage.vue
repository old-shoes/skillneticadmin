<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";

import { getAdminPointLogs } from "@/api";
import { adminRoleOptions, loadAdminRole, saveAdminRole } from "@/api/admin/admin-role";
import type { AdminPointLogItem, AdminRole } from "@/types";

const currentRole = ref<AdminRole>(loadAdminRole());
const loading = ref(false);
const items = ref<AdminPointLogItem[]>([]);
const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
});

const filters = reactive({
  q: "",
  eventType: "",
});

function formatDate(value: string) {
  return new Date(value).toLocaleString("zh-CN");
}

async function loadItems() {
  loading.value = true;
  try {
    const response = await getAdminPointLogs(
      {
        q: filters.q || undefined,
        eventType: filters.eventType || undefined,
        page: pagination.page,
        pageSize: pagination.pageSize,
      },
      currentRole.value,
    );
    items.value = response.items;
    pagination.total = response.total;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载积分日志失败");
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
  filters.eventType = "";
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
        <div class="page-title">积分日志</div>
        <div class="page-desc">查看用户积分变化来源和明细。</div>
      </div>
      <a-select v-model:value="currentRole" :options="adminRoleOptions" style="width: 220px" />
    </div>

    <div class="filters-grid">
      <a-input v-model:value="filters.q" allow-clear placeholder="搜索用户邮箱或昵称" />
      <a-input v-model:value="filters.eventType" allow-clear placeholder="按 event_type 筛选" />
      <div class="filter-actions">
        <a-button type="primary" @click="applyFilters">筛选</a-button>
        <a-button @click="resetFilters">重置</a-button>
      </div>
    </div>

    <a-table :loading="loading" :data-source="items" :pagination="false" row-key="id">
      <a-table-column title="时间" key="created_at" :width="180">
        <template #default="{ record }: { record: AdminPointLogItem }">
          {{ formatDate(record.created_at) }}
        </template>
      </a-table-column>
      <a-table-column title="用户" key="user_nickname" :width="220">
        <template #default="{ record }: { record: AdminPointLogItem }">
          <div>{{ record.user_nickname || "-" }}</div>
          <div class="subline">{{ record.user_email || "-" }}</div>
        </template>
      </a-table-column>
      <a-table-column title="事件" data-index="event_type" :width="140" />
      <a-table-column title="变化" key="points_change" :width="100">
        <template #default="{ record }: { record: AdminPointLogItem }">
          <span :class="record.points_change >= 0 ? 'is-positive' : 'is-negative'">
            {{ record.points_change >= 0 ? `+${record.points_change}` : record.points_change }}
          </span>
        </template>
      </a-table-column>
      <a-table-column title="变化前" data-index="points_before" :width="100" />
      <a-table-column title="变化后" data-index="points_after" :width="100" />
      <a-table-column title="说明" data-index="description" />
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
  grid-template-columns: 1.2fr 220px auto;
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

.is-positive {
  color: #0f766e;
  font-weight: 700;
}

.is-negative {
  color: #b91c1c;
  font-weight: 700;
}

.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20px;
}
</style>
