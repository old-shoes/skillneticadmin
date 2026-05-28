<script setup lang="ts">
import type {
  CategoryAdminRole,
  TutorialCategoryPayload,
  TutorialDifficulty,
} from "@/types";

import type { Color } from "ant-design-vue/es/color-picker";

function updateColor(value: string | Color) {
  if (typeof value === "string") {
    return value;
  }
  return value.toHexString();
}

defineProps<{
  open: boolean;
  editingId: string | null;
  saving: boolean;
  canManage: boolean;
  role: CategoryAdminRole;
  form: TutorialCategoryPayload;
  iconOptions: string[];
  categoryGroupOptions: Array<{ label: string; value: string }>;
  categorySceneOptions: Array<{ label: string; value: string }>;
  difficultyOptions: Array<{ label: string; value: TutorialDifficulty }>;
}>();

defineEmits<{
  (event: "update:open", value: boolean): void;
  (event: "submit"): void;
}>();
</script>

<template>
  <a-modal
    :open="open"
    :title="editingId ? '编辑分类' : '新增分类'"
    :confirm-loading="saving"
    :ok-button-props="{ disabled: !canManage }"
    width="720px"
    @update:open="$emit('update:open', $event)"
    @ok="$emit('submit')"
  >
    <a-form layout="vertical">
      <div class="form-grid">
        <a-form-item label="分类名称" required>
          <a-input v-model:value="form.name" :maxlength="20" show-count :disabled="!canManage" />
        </a-form-item>
        <a-form-item label="Slug" required>
          <a-input v-model:value="form.slug" :disabled="!canManage" />
        </a-form-item>
        <a-form-item label="图标" required>
          <div class="icon-picker">
            <a-button
              v-for="icon in iconOptions"
              :key="icon"
              class="icon-picker-item"
              :class="{ active: form.icon === icon }"
              :disabled="!canManage"
              @click="form.icon = icon"
            >
              <img :src="`/icons/category-admin/${icon}.svg`" :alt="icon" class="icon-picker-image" />
              <span>{{ icon }}</span>
            </a-button>
          </div>
        </a-form-item>
        <a-form-item label="颜色">
          <div class="color-row">
            <a-color-picker
              :value="form.color"
              class="color-picker"
              :disabled="!canManage"
              @change="form.color = updateColor($event)"
            />
            <a-input v-model:value="form.color" :disabled="!canManage" />
          </div>
        </a-form-item>
        <a-form-item label="分类分组">
          <a-select v-model:value="form.group" allow-clear :options="categoryGroupOptions" :disabled="!canManage" />
        </a-form-item>
        <a-form-item label="学习场景">
          <a-select v-model:value="form.scene" allow-clear :options="categorySceneOptions" :disabled="!canManage" />
        </a-form-item>
        <a-form-item label="默认难度">
          <a-select
            v-model:value="form.difficulty"
            allow-clear
            :disabled="!canManage"
            :options="difficultyOptions.map((item) => ({ label: item.label, value: item.value }))"
          />
        </a-form-item>
        <a-form-item label="排序值">
          <a-input-number v-model:value="form.sortOrder" :min="0" style="width: 100%" :disabled="!canManage" />
        </a-form-item>
      </div>
      <a-form-item label="描述">
        <a-textarea v-model:value="form.description" :rows="3" :maxlength="255" :disabled="!canManage" />
      </a-form-item>
      <div class="switch-row">
        <a-form-item label="是否热门">
          <a-switch v-model:checked="form.isHot" :disabled="!canManage" />
        </a-form-item>
        <a-form-item label="是否启用">
          <a-switch v-model:checked="form.isEnabled" :disabled="!canManage" />
        </a-form-item>
      </div>
      <div v-if="!canManage" class="permission-note">
        当前角色为 {{ role }}，只有查看权限，不能提交分类变更。
      </div>
    </a-form>
  </a-modal>
</template>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.switch-row {
  display: flex;
  gap: 24px;
}

.icon-picker {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.icon-picker-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: auto;
  padding: 10px 12px;
  border: 1px solid rgba(226, 232, 240, 0.92);
  border-radius: 14px;
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;
}

.icon-picker-item.active {
  border-color: #1677ff;
  background: #eff6ff;
  box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.12);
}

.icon-picker-item:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}

.icon-picker-image {
  width: 22px;
  height: 22px;
  object-fit: contain;
}

.color-row {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  gap: 12px;
}

.color-picker {
  width: 52px;
  height: 32px;
}

.permission-note {
  color: #64748b;
  font-size: 13px;
}
</style>
