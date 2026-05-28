<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { Modal, message } from "ant-design-vue";
import { createLearningPath, deleteLearningPath, getLearningPaths, updateLearningPath } from "@/api";
import type { LearningPath } from "@/types";

const open = ref(false);
const loading = ref(false);
const saving = ref(false);
const items = ref<LearningPath[]>([]);
const editingId = ref<string | null>(null);

const form = reactive({
  title: "",
  slug: "",
  description: "",
  icon: "path-beginner",
  sortOrder: 0,
  isEnabled: true,
});

async function loadItems() {
  loading.value = true;
  try {
    items.value = await getLearningPaths();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载学习路径失败");
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingId.value = null;
  Object.assign(form, {
    title: "",
    slug: "",
    description: "",
    icon: "path-beginner",
    sortOrder: 0,
    isEnabled: true,
  });
  open.value = true;
}

function openEdit(item: LearningPath) {
  editingId.value = item.id;
  Object.assign(form, {
    title: item.title,
    slug: item.slug,
    description: item.description,
    icon: item.icon,
    sortOrder: item.sortOrder,
    isEnabled: item.isEnabled,
  });
  open.value = true;
}

async function submit() {
  saving.value = true;
  try {
    if (editingId.value) {
      await updateLearningPath(editingId.value, form);
      message.success("学习路径已更新");
    } else {
      await createLearningPath(form);
      message.success("学习路径已创建");
    }
    open.value = false;
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "保存失败");
  } finally {
    saving.value = false;
  }
}

function confirmDelete(item: LearningPath) {
  Modal.confirm({
    title: `确认删除学习路径「${item.title}」？`,
    content: "删除后后台不再显示该学习路径。",
    okButtonProps: { danger: true },
    async onOk() {
      try {
        await deleteLearningPath(item.id);
        message.success("学习路径已删除");
        await loadItems();
      } catch (error) {
        message.error(error instanceof Error ? error.message : "删除失败");
      }
    },
  });
}

onMounted(() => {
  void loadItems();
});
</script>

<template>
  <div class="page-card page-section">
    <div class="page-head">
      <div>
        <div class="page-title">学习路径管理</div>
        <div class="page-desc">管理教程学习路径，支持新增、编辑、启用和删除。</div>
      </div>
      <a-button type="primary" size="large" @click="openCreate">新增学习路径</a-button>
    </div>

    <a-table :loading="loading" :data-source="items" row-key="id" :pagination="false" style="margin-top: 24px">
      <a-table-column title="路径名称" data-index="title" />
      <a-table-column title="Slug" data-index="slug" />
      <a-table-column title="图标" data-index="icon" />
      <a-table-column title="描述" data-index="description" />
      <a-table-column title="教程数" data-index="tutorialCount" />
      <a-table-column title="排序" data-index="sortOrder" />
      <a-table-column title="状态">
        <template #default="{ record }: { record: LearningPath }">
          <a-tag :color="record.isEnabled ? 'green' : 'default'">{{ record.isEnabled ? "启用" : "禁用" }}</a-tag>
        </template>
      </a-table-column>
      <a-table-column title="操作" :width="180">
        <template #default="{ record }: { record: LearningPath }">
          <a-space>
            <a-button type="link" @click="openEdit(record)">编辑</a-button>
            <a-button danger type="link" @click="confirmDelete(record)">删除</a-button>
          </a-space>
        </template>
      </a-table-column>
    </a-table>

    <a-modal v-model:open="open" :title="editingId ? '编辑学习路径' : '新增学习路径'" :confirm-loading="saving" @ok="submit">
      <a-form layout="vertical">
        <a-form-item label="路径名称"><a-input v-model:value="form.title" /></a-form-item>
        <a-form-item label="Slug"><a-input v-model:value="form.slug" /></a-form-item>
        <a-form-item label="图标"><a-input v-model:value="form.icon" /></a-form-item>
        <a-form-item label="描述"><a-textarea v-model:value="form.description" :rows="3" /></a-form-item>
        <a-form-item label="排序"><a-input-number v-model:value="form.sortOrder" :min="0" style="width: 100%" /></a-form-item>
        <a-form-item label="启用"><a-switch v-model:checked="form.isEnabled" /></a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped></style>
