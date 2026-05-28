<script setup lang="ts">
import type { TutorialCategory, TutorialDifficulty } from "@/types";

defineProps<{
  items: TutorialCategory[];
  loading: boolean;
  page: number;
  pageSize: number;
  total: number;
  canManage: boolean;
  categoryGroupOptions: Array<{ label: string; value: string }>;
  categorySceneOptions: Array<{ label: string; value: string }>;
  difficultyOptions: Array<{ label: string; value: TutorialDifficulty }>;
}>();

defineEmits<{
  (event: "edit", item: TutorialCategory): void;
  (event: "toggle", item: TutorialCategory): void;
  (event: "delete", item: TutorialCategory): void;
  (event: "pageChange", page: number, pageSize: number): void;
}>();

function difficultyLabel(
  value: TutorialDifficulty | null | undefined,
  options: Array<{ label: string; value: TutorialDifficulty }>,
) {
  return options.find((item) => item.value === value)?.label || "-";
}

function findOptionLabel(options: Array<{ label: string; value: string }>, value?: string | null) {
  return options.find((item) => item.value === value)?.label || "-";
}
</script>

<template>
  <a-table
    :loading="loading"
    :data-source="items"
    row-key="id"
    :pagination="false"
    style="margin-top: 12px"
    :scroll="{ x: 1180 }"
  >
    <a-table-column title="ID" key="id" :width="220">
      <template #default="{ record }: { record: TutorialCategory }">
        <span class="category-id">{{ record.id }}</span>
      </template>
    </a-table-column>
    <a-table-column title="分类名称" data-index="name" :width="140" />
    <a-table-column title="Slug" data-index="slug" :width="140" />
    <a-table-column title="图标" :width="90">
      <template #default="{ record }: { record: TutorialCategory }">
        <img :src="`/icons/category-admin/${record.icon}.svg`" :alt="record.icon" class="category-icon" />
      </template>
    </a-table-column>
    <a-table-column title="颜色" :width="90">
      <template #default="{ record }: { record: TutorialCategory }">
        <span class="color-dot" :style="{ background: record.color }" />
      </template>
    </a-table-column>
    <a-table-column title="分组" :width="110">
      <template #default="{ record }: { record: TutorialCategory }">
        {{ findOptionLabel(categoryGroupOptions, record.group) }}
      </template>
    </a-table-column>
    <a-table-column title="场景" :width="110">
      <template #default="{ record }: { record: TutorialCategory }">
        {{ findOptionLabel(categorySceneOptions, record.scene) }}
      </template>
    </a-table-column>
    <a-table-column title="难度" :width="90">
      <template #default="{ record }: { record: TutorialCategory }">
        {{ difficultyLabel(record.difficulty, difficultyOptions) }}
      </template>
    </a-table-column>
    <a-table-column title="教程数量" data-index="tutorialCount" :width="96" />
    <a-table-column title="排序" data-index="sortOrder" :width="90" />
    <a-table-column title="状态" :width="90">
      <template #default="{ record }: { record: TutorialCategory }">
        <a-tag :color="record.isEnabled ? 'green' : 'default'">{{ record.isEnabled ? "启用" : "禁用" }}</a-tag>
      </template>
    </a-table-column>
    <a-table-column title="创建时间" :width="180">
      <template #default="{ record }: { record: TutorialCategory }">
        {{ new Date(record.createdAt).toLocaleString("zh-CN") }}
      </template>
    </a-table-column>
    <a-table-column title="操作" :width="230" fixed="right">
      <template #default="{ record }: { record: TutorialCategory }">
        <a-space v-if="canManage">
          <a-button type="link" @click="$emit('edit', record)">编辑</a-button>
          <a-button type="link" @click="$emit('toggle', record)">{{ record.isEnabled ? "禁用" : "启用" }}</a-button>
          <a-button danger type="link" @click="$emit('delete', record)">删除</a-button>
        </a-space>
        <a-tag v-else color="default">只读</a-tag>
      </template>
    </a-table-column>
  </a-table>

  <div class="table-footer">
    <div class="table-summary">共 {{ total }} 个分类</div>
    <a-pagination
      :current="page"
      :page-size="pageSize"
      :total="total"
      :show-size-changer="true"
      @change="(nextPage: number, nextPageSize: number) => $emit('pageChange', nextPage, nextPageSize)"
    />
  </div>
</template>

<style scoped>
.category-id {
  color: #64748b;
  font-size: 12px;
}

.category-icon {
  width: 22px;
  height: 22px;
  object-fit: contain;
}

.color-dot {
  display: inline-flex;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.3);
}

.table-summary {
  color: #64748b;
}
</style>
