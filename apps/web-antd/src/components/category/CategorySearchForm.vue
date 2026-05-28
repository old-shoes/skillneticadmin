<script setup lang="ts">
defineProps<{
  q: string;
  status?: "enabled" | "disabled";
  statusOptions: ReadonlyArray<{ label: string; value?: "enabled" | "disabled" }>;
}>();

defineEmits<{
  (event: "update:q", value: string): void;
  (event: "update:status", value?: "enabled" | "disabled"): void;
  (event: "search"): void;
  (event: "reset"): void;
}>();
</script>

<template>
  <div class="filters-grid category-filters">
    <a-input-search
      :value="q"
      allow-clear
      placeholder="搜索分类名称..."
      @update:value="$emit('update:q', $event)"
      @search="$emit('search')"
    />
    <a-select
      :value="status"
      allow-clear
      placeholder="全部状态"
      :options="statusOptions"
      @update:value="$emit('update:status', $event)"
    />
    <div class="filter-actions">
      <a-button type="primary" @click="$emit('search')">搜索</a-button>
      <a-button @click="$emit('reset')">重置</a-button>
    </div>
  </div>
</template>

<style scoped>
.category-filters {
  grid-template-columns: minmax(240px, 1fr) 180px auto;
  align-items: center;
}
</style>
