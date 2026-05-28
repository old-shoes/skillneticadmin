<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";

import { getAdminUserDetail, getAdminUserPointLogs, getAdminUserSubmissions, getAdminUsers } from "@/api";
import { adminRoleOptions, loadAdminRole, saveAdminRole } from "@/api/admin/admin-role";
import type { AdminPointLogItem, AdminRole, AdminUserDetail, AdminUserListItem, SkillSubmissionListItem } from "@/types";

const currentRole = ref<AdminRole>(loadAdminRole());
const loading = ref(false);
const detailLoading = ref(false);
const items = ref<AdminUserListItem[]>([]);
const selected = ref<AdminUserDetail | null>(null);
const selectedPoints = ref<AdminPointLogItem[]>([]);
const selectedSubmissions = ref<SkillSubmissionListItem[]>([]);

const filters = reactive({
  q: "",
  status: undefined as "active" | "disabled" | undefined,
  githubConnected: undefined as boolean | undefined,
});

const pagination = reactive({
  page: 1,
  pageSize: 12,
  total: 0,
});

const statusOptions = [
  { label: "全部状态", value: undefined },
  { label: "活跃", value: "active" },
  { label: "停用", value: "disabled" },
];

const boolOptions = [
  { label: "全部", value: undefined },
  { label: "已连接", value: true },
  { label: "未连接", value: false },
];

function formatDate(value?: string | null) {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleString("zh-CN");
}

async function loadItems() {
  loading.value = true;
  try {
    const response = await getAdminUsers(
      {
        q: filters.q || undefined,
        status: filters.status,
        githubConnected: filters.githubConnected,
        page: pagination.page,
        pageSize: pagination.pageSize,
      },
      currentRole.value,
    );
    items.value = response.items;
    pagination.total = response.total;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载用户列表失败");
  } finally {
    loading.value = false;
  }
}

async function openDetail(item: AdminUserListItem) {
  detailLoading.value = true;
  try {
    const [user, points, submissions] = await Promise.all([
      getAdminUserDetail(item.id, currentRole.value),
      getAdminUserPointLogs(item.id, 1, 5, currentRole.value),
      getAdminUserSubmissions(item.id, 1, 5, currentRole.value),
    ]);
    selected.value = user;
    selectedPoints.value = points.items;
    selectedSubmissions.value = submissions.items;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载用户详情失败");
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
  filters.status = undefined;
  filters.githubConnected = undefined;
  pagination.page = 1;
  void loadItems();
}

watch(currentRole, async (value) => {
  saveAdminRole(value);
  selected.value = null;
  selectedPoints.value = [];
  selectedSubmissions.value = [];
  await loadItems();
});

onMounted(() => {
  void loadItems();
});
</script>

<template>
  <div class="user-page">
    <div class="page-card page-section">
      <div class="page-head">
        <div>
          <div class="page-title">用户管理</div>
          <div class="page-desc">查看用户账号状态、积分、GitHub 连接和投稿情况。</div>
        </div>
        <a-select v-model:value="currentRole" :options="adminRoleOptions" style="width: 220px" />
      </div>

      <div class="filters-grid user-filter-grid">
        <a-input v-model:value="filters.q" allow-clear placeholder="邮箱或昵称" />
        <a-select v-model:value="filters.status" allow-clear placeholder="状态" :options="statusOptions" />
        <a-select v-model:value="filters.githubConnected" allow-clear placeholder="GitHub 连接" :options="boolOptions" />
        <div class="filter-actions">
          <a-button type="primary" @click="applyFilters">筛选</a-button>
          <a-button @click="resetFilters">重置</a-button>
        </div>
      </div>
    </div>

    <div class="page-split">
      <section class="page-card page-section">
        <a-table :loading="loading" :data-source="items" row-key="id" :pagination="false">
          <a-table-column title="用户" key="nickname" :width="240">
            <template #default="{ record }: { record: AdminUserListItem }">
              <button type="button" class="link-button" @click="openDetail(record)">{{ record.nickname }}</button>
              <div class="subline">{{ record.email }}</div>
            </template>
          </a-table-column>
          <a-table-column title="状态" key="status" :width="100">
            <template #default="{ record }: { record: AdminUserListItem }">
              <a-tag :color="record.is_active ? 'green' : 'default'">{{ record.is_active ? "活跃" : "停用" }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="积分" data-index="points" :width="90" />
          <a-table-column title="GitHub" key="github" :width="110">
            <template #default="{ record }: { record: AdminUserListItem }">
              {{ record.github_connected ? "已连接" : "未连接" }}
            </template>
          </a-table-column>
          <a-table-column title="投稿" data-index="submission_count" :width="90" />
          <a-table-column title="收藏" data-index="favorite_count" :width="90" />
          <a-table-column title="求助帖" data-index="help_post_count" :width="100" />
          <a-table-column title="最近登录" key="last_login_at" :width="180">
            <template #default="{ record }: { record: AdminUserListItem }">
              {{ formatDate(record.last_login_at) }}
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
            <div class="page-title">用户详情</div>
            <div class="page-desc">最近 5 条积分和投稿记录</div>
          </div>
        </div>

        <a-spin :spinning="detailLoading">
          <div v-if="!selected" class="empty-box">从左侧选择用户查看详情</div>
          <div v-else class="detail-stack">
            <div>
              <div class="detail-title">{{ selected.nickname }}</div>
              <div class="detail-subtitle">{{ selected.email }}</div>
            </div>
            <dl class="detail-grid">
              <div><dt>积分</dt><dd>{{ selected.points }}</dd></div>
              <div><dt>等级</dt><dd>{{ selected.level || "-" }}</dd></div>
              <div><dt>地区</dt><dd>{{ selected.location || "-" }}</dd></div>
              <div><dt>语言</dt><dd>{{ selected.locale || "-" }}</dd></div>
              <div><dt>最近登录</dt><dd>{{ formatDate(selected.last_login_at) }}</dd></div>
              <div><dt>登录 IP</dt><dd>{{ selected.last_login_ip || "-" }}</dd></div>
            </dl>

            <div>
              <div class="detail-label">最近积分记录</div>
              <div v-if="!selectedPoints.length" class="empty-box">暂无积分记录</div>
              <div v-else class="compact-list">
                <div v-for="item in selectedPoints" :key="item.id" class="compact-item">
                  <div>{{ item.event_type }} · {{ item.points_change }}</div>
                  <div class="subline">{{ formatDate(item.created_at) }}</div>
                </div>
              </div>
            </div>

            <div>
              <div class="detail-label">最近投稿</div>
              <div v-if="!selectedSubmissions.length" class="empty-box">暂无投稿</div>
              <div v-else class="compact-list">
                <div v-for="item in selectedSubmissions" :key="item.id" class="compact-item">
                  <div>{{ item.title }}</div>
                  <div class="subline">{{ item.status }} · {{ formatDate(item.updatedAt) }}</div>
                </div>
              </div>
            </div>
          </div>
        </a-spin>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.user-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.user-filter-grid {
  grid-template-columns: 1.2fr 180px 180px auto;
  margin-top: 20px;
}

.filter-actions {
  display: flex;
  gap: 12px;
}

.page-split {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(340px, 0.9fr);
  gap: 20px;
}

.link-button {
  padding: 0;
  border: 0;
  background: transparent;
  color: #1d4ed8;
  cursor: pointer;
}

.subline {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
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

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 18px;
  margin: 0;
}

.detail-grid dt {
  color: #64748b;
  font-size: 12px;
}

.detail-grid dd {
  margin: 6px 0 0;
  font-weight: 600;
}

.detail-label {
  margin-bottom: 8px;
  color: #64748b;
  font-size: 12px;
}

.compact-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.compact-item {
  padding: 12px 14px;
  border-radius: 14px;
  background: #f8fafc;
}

@media (max-width: 1280px) {
  .page-split {
    grid-template-columns: 1fr;
  }
}
</style>
