<script setup lang="ts">
import type { TutorialCategoryStats } from "@/types";

defineProps<{
  stats: TutorialCategoryStats;
}>();
</script>

<template>
  <div class="page-card page-section">
    <div class="side-title">分类统计</div>
    <div class="stats-grid">
      <div class="stats-item">
        <div class="stats-label">全部分类</div>
        <div class="stats-value">{{ stats.totalCategories }}</div>
      </div>
      <div class="stats-item">
        <div class="stats-label">启用分类</div>
        <div class="stats-value">{{ stats.enabledCategories }}</div>
      </div>
      <div class="stats-item">
        <div class="stats-label">禁用分类</div>
        <div class="stats-value">{{ stats.disabledCategories }}</div>
      </div>
      <div class="stats-item">
        <div class="stats-label">分类教程总数</div>
        <div class="stats-value">{{ stats.totalTutorials }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.side-title {
  font-size: 18px;
  font-weight: 700;
}

.stats-grid {
  display: grid;
  gap: 12px;
  margin-top: 18px;
}

.stats-item {
  border: 1px solid rgba(226, 232, 240, 0.9);
  border-radius: 16px;
  padding: 14px 16px;
  background: #f8fbff;
}

.stats-label {
  color: #64748b;
  font-size: 13px;
}

.stats-value {
  margin-top: 8px;
  font-size: 26px;
  font-weight: 700;
}
</style>
