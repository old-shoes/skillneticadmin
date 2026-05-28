<script setup lang="ts">
import type { TutorialCategory } from "@/types";

defineProps<{
  items: TutorialCategory[];
  sortSaving: boolean;
  canManage: boolean;
  draggingIndex: number | null;
  dragOverIndex: number | null;
}>();

defineEmits<{
  (event: "save"): void;
  (event: "move", index: number, direction: -1 | 1): void;
  (event: "dragstart", index: number): void;
  (event: "dragenter", index: number): void;
  (event: "drop", index: number): void;
  (event: "dragend"): void;
}>();
</script>

<template>
  <div class="page-card page-section">
    <div class="side-head">
      <div class="side-title">分类排序</div>
      <a-button type="primary" :loading="sortSaving" :disabled="!canManage" @click="$emit('save')">保存排序</a-button>
    </div>
    <div class="sort-tip">支持拖拽排序，也可继续使用上移 / 下移。</div>
    <div class="sort-list">
      <div
        v-for="(item, index) in items"
        :key="item.id"
        class="sort-item"
        :class="{
          dragging: draggingIndex === index,
          'drag-over': dragOverIndex === index && draggingIndex !== index,
        }"
        :draggable="canManage"
        @dragstart="$emit('dragstart', index)"
        @dragenter.prevent="$emit('dragenter', index)"
        @dragover.prevent
        @drop.prevent="$emit('drop', index)"
        @dragend="$emit('dragend')"
      >
        <div>
          <div class="sort-name">{{ item.name }}</div>
          <div class="sort-meta">排序值 {{ item.sortOrder }}</div>
        </div>
        <a-space>
          <a-button size="small" :disabled="index === 0 || !canManage" @click="$emit('move', index, -1)">上移</a-button>
          <a-button size="small" :disabled="index === items.length - 1 || !canManage" @click="$emit('move', index, 1)">下移</a-button>
        </a-space>
      </div>
    </div>
  </div>
</template>

<style scoped>
.side-title {
  font-size: 18px;
  font-weight: 700;
}

.side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sort-tip {
  margin-top: 12px;
  color: #64748b;
  font-size: 12px;
}

.sort-list {
  display: grid;
  gap: 10px;
  margin-top: 18px;
}

.sort-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: 1px solid rgba(226, 232, 240, 0.9);
  border-radius: 16px;
  padding: 12px 14px;
  background: #fafcff;
  cursor: move;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}

.sort-item.dragging {
  opacity: 0.66;
}

.sort-item.drag-over {
  border-color: #1677ff;
  background: #eff6ff;
  transform: translateY(-1px);
}

.sort-name {
  font-weight: 600;
}

.sort-meta {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
}
</style>
