<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { message } from "ant-design-vue";
import * as echarts from "echarts";

import { getAdminDashboardOverview, getAdminDashboardTodos, getAdminDashboardTrends, getAdminMe } from "@/api";
import { adminRoleOptions, loadAdminRole, saveAdminRole } from "@/api/admin/admin-role";
import type { AdminOverviewStats, AdminRole, AdminSession, AdminTodoData, AdminTrendSeries } from "@/types";

const currentRole = ref<AdminRole>(loadAdminRole());
const loading = ref(false);
const trendLoading = ref(false);
const profile = ref<AdminSession | null>(null);
const overview = ref<AdminOverviewStats | null>(null);
const todos = ref<AdminTodoData | null>(null);
const trends = ref<AdminTrendSeries | null>(null);
const range = ref<"7d" | "30d">("7d");
const chartRef = ref<HTMLDivElement | null>(null);

const statCards = computed(() => {
  const value = overview.value;
  if (!value) {
    return [];
  }
  return [
    { label: "今日注册", value: value.todayRegisteredUsers },
    { label: "今日提交", value: value.todaySkillSubmissions },
    { label: "待审核 Skill", value: value.pendingSkillSubmissions },
    { label: "已发布 Skill", value: value.publishedSkills },
    { label: "今日访问", value: value.todayPageViews },
    { label: "今日收藏", value: value.todayFavorites },
    { label: "求助帖总量", value: value.helpPostCount },
    { label: "待处理举报", value: value.pendingReportCount },
  ];
});

function formatDate(value?: string | null) {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleString("zh-CN");
}

function renderChart() {
  if (!chartRef.value || !trends.value) {
    return;
  }
  const chart = echarts.getInstanceByDom(chartRef.value) || echarts.init(chartRef.value);
  chart.setOption({
    color: ["#1d4ed8", "#f97316", "#0f766e"],
    tooltip: { trigger: "axis" },
    legend: { data: ["注册", "提交", "访问"] },
    grid: { top: 48, left: 24, right: 24, bottom: 24 },
    xAxis: {
      type: "category",
      data: trends.value.dates,
      axisTick: { show: false },
    },
    yAxis: {
      type: "value",
      splitLine: {
        lineStyle: {
          color: "rgba(148, 163, 184, 0.22)",
        },
      },
    },
    series: [
      {
        name: "注册",
        type: "line",
        smooth: true,
        data: trends.value.registeredUsers,
      },
      {
        name: "提交",
        type: "line",
        smooth: true,
        data: trends.value.skillSubmissions,
      },
      {
        name: "访问",
        type: "bar",
        barMaxWidth: 24,
        data: trends.value.pageViews,
      },
    ],
  });
}

async function loadOverview() {
  loading.value = true;
  try {
    const [me, stats, todoData] = await Promise.all([
      getAdminMe(currentRole.value),
      getAdminDashboardOverview(currentRole.value),
      getAdminDashboardTodos(currentRole.value),
    ]);
    profile.value = me;
    overview.value = stats;
    todos.value = todoData;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载后台工作台失败");
  } finally {
    loading.value = false;
  }
}

async function loadTrends() {
  trendLoading.value = true;
  try {
    trends.value = await getAdminDashboardTrends(range.value, currentRole.value);
    renderChart();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载趋势数据失败");
  } finally {
    trendLoading.value = false;
  }
}

watch(currentRole, async (value) => {
  saveAdminRole(value);
  await loadOverview();
  await loadTrends();
});

watch(range, async () => {
  await loadTrends();
});

onMounted(async () => {
  await loadOverview();
  await loadTrends();
});
</script>

<template>
  <div class="dashboard-page">
    <section class="page-card hero-panel">
      <div>
        <div class="hero-kicker">Skillnetic Admin</div>
        <h1>后台工作台</h1>
        <p>这一版只接当前已经有后端接口支撑的后台能力，围绕 Skill、用户、运营信息和审核任务展开。</p>
      </div>
      <div class="hero-side">
        <div class="hero-profile">
          <div class="hero-label">当前身份</div>
          <div class="hero-role">{{ profile?.nickname || "加载中" }}</div>
          <div class="hero-meta">{{ profile?.role || "-" }}</div>
        </div>
        <a-select v-model:value="currentRole" :options="adminRoleOptions" style="width: 220px" />
      </div>
    </section>

    <section class="stats-grid">
      <article v-for="item in statCards" :key="item.label" class="page-card stat-card">
        <div class="stat-label">{{ item.label }}</div>
        <div class="stat-value">{{ item.value }}</div>
      </article>
    </section>

    <section class="content-grid">
      <article class="page-card page-section chart-panel">
        <div class="page-head">
          <div>
            <div class="page-title">最近趋势</div>
            <div class="page-desc">注册、Skill 提交和访问量走势</div>
          </div>
          <a-segmented v-model:value="range" :options="[{ label: '7 天', value: '7d' }, { label: '30 天', value: '30d' }]" />
        </div>
        <a-spin :spinning="trendLoading">
          <div ref="chartRef" class="chart-box" />
        </a-spin>
      </article>

      <article class="page-card page-section todo-panel">
        <div class="page-head">
          <div>
            <div class="page-title">待办清单</div>
            <div class="page-desc">优先关注正在积压的内容</div>
          </div>
        </div>

        <div class="todo-block">
          <div class="todo-title">待审核 Skill</div>
          <div v-if="!todos?.pendingSubmissions?.length" class="empty-box">暂无待审核提交</div>
          <div v-else class="todo-list">
            <div v-for="item in todos.pendingSubmissions" :key="item.id" class="todo-item">
              <div class="todo-item-title">{{ item.title }}</div>
              <div class="todo-item-meta">{{ formatDate(item.submitted_at) }}</div>
            </div>
          </div>
        </div>

        <div class="todo-block">
          <div class="todo-title">最新求助帖</div>
          <div v-if="!todos?.latestHelpPosts?.length" class="empty-box">暂无求助帖</div>
          <div v-else class="todo-list">
            <div v-for="item in todos.latestHelpPosts" :key="item.id" class="todo-item">
              <div class="todo-item-title">{{ item.title }}</div>
              <div class="todo-item-meta">{{ formatDate(item.created_at) }}</div>
            </div>
          </div>
        </div>
      </article>
    </section>
  </div>
</template>

<style scoped>
.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.hero-panel {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  padding: 28px;
  border-radius: 28px;
  background:
    radial-gradient(circle at top left, rgba(37, 99, 235, 0.18), transparent 34%),
    linear-gradient(135deg, #f8fafc, #eef4ff 58%, #fff7ed);
  border: 1px solid rgba(148, 163, 184, 0.2);
}

.hero-kicker {
  font-size: 12px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #475569;
  margin-bottom: 10px;
}

.hero-panel h1 {
  margin: 0;
  font-size: 34px;
  line-height: 1.1;
}

.hero-panel p {
  max-width: 680px;
  margin: 12px 0 0;
  color: #475569;
}

.hero-side {
  display: flex;
  min-width: 240px;
  flex-direction: column;
  align-items: flex-end;
  gap: 16px;
}

.hero-profile {
  width: 100%;
  padding: 18px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.86);
  border: 1px solid rgba(148, 163, 184, 0.18);
}

.hero-label {
  font-size: 12px;
  color: #64748b;
}

.hero-role {
  margin-top: 8px;
  font-size: 22px;
  font-weight: 700;
  color: #0f172a;
}

.hero-meta {
  margin-top: 6px;
  color: #475569;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.stat-card {
  padding: 18px 20px;
}

.stat-label {
  color: #64748b;
  font-size: 13px;
}

.stat-value {
  margin-top: 8px;
  font-size: 28px;
  font-weight: 700;
  color: #0f172a;
}

.content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(320px, 0.95fr);
  gap: 20px;
}

.chart-panel,
.todo-panel {
  min-height: 420px;
}

.chart-box {
  height: 320px;
  margin-top: 18px;
}

.todo-block + .todo-block {
  margin-top: 24px;
}

.todo-title {
  margin-bottom: 12px;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.todo-item {
  padding: 14px 16px;
  border-radius: 16px;
  background: #f8fafc;
  border: 1px solid rgba(148, 163, 184, 0.16);
}

.todo-item-title {
  font-weight: 600;
  color: #0f172a;
}

.todo-item-meta,
.empty-box {
  margin-top: 6px;
  color: #64748b;
  font-size: 13px;
}

@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .content-grid {
    grid-template-columns: 1fr;
  }
}
</style>
