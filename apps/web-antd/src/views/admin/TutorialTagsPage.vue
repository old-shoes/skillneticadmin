<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { Modal, message } from "ant-design-vue";
import { createTutorialTag, deleteTutorialTag, getTutorialTags, updateTutorialTag } from "@/api";
import type { TutorialTagListItem } from "@/types";

const open = ref(false);
const loading = ref(false);
const saving = ref(false);
const items = ref<TutorialTagListItem[]>([]);
const editingId = ref<string | null>(null);

const form = reactive({
  name: "",
  slug: "",
  tutorialCount: 0,
  isHot: false,
  isEnabled: true,
  sortOrder: 0,
});

async function loadItems() {
  loading.value = true;
  try {
    items.value = await getTutorialTags();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载标签失败");
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingId.value = null;
  Object.assign(form, {
    name: "",
    slug: "",
    tutorialCount: 0,
    isHot: false,
    isEnabled: true,
    sortOrder: 0,
  });
  open.value = true;
}

function openEdit(item: TutorialTagListItem) {
  editingId.value = item.id;
  Object.assign(form, {
    name: item.name,
    slug: item.slug,
    tutorialCount: item.tutorialCount,
    isHot: item.isHot,
    isEnabled: item.isEnabled,
    sortOrder: item.sortOrder,
  });
  open.value = true;
}

async function submit() {
  saving.value = true;
  try {
    if (editingId.value) {
      await updateTutorialTag(editingId.value, form);
      message.success("标签已更新");
    } else {
      await createTutorialTag(form);
      message.success("标签已创建");
    }
    open.value = false;
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "保存失败");
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(item: TutorialTagListItem) {
  try {
    await updateTutorialTag(item.id, {
      name: item.name,
      slug: item.slug,
      sortOrder: item.sortOrder,
      isHot: item.isHot,
      isEnabled: !item.isEnabled,
    });
    message.success(item.isEnabled ? "标签已禁用" : "标签已启用");
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "状态更新失败");
  }
}

async function toggleHot(item: TutorialTagListItem) {
  try {
    await updateTutorialTag(item.id, {
      name: item.name,
      slug: item.slug,
      sortOrder: item.sortOrder,
      isHot: !item.isHot,
      isEnabled: item.isEnabled,
    });
    message.success(item.isHot ? "已取消热门标签" : "已设为热门标签");
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "热门状态更新失败");
  }
}

function confirmDelete(item: TutorialTagListItem) {
  Modal.confirm({
    title: `确认删除标签「${item.name}」？`,
    content: "删除后后台不再显示该标签。",
    okButtonProps: { danger: true },
    async onOk() {
      try {
        await deleteTutorialTag(item.id);
        message.success("标签已删除");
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
        <div class="page-title">标签管理</div>
        <div class="page-desc">管理教程标签，支持热门标签和启用状态维护。</div>
      </div>
      <a-button type="primary" size="large" @click="openCreate">新增标签</a-button>
    </div>

    <a-table :loading="loading" :data-source="items" row-key="id" :pagination="false" style="margin-top: 24px">
      <a-table-column title="标签名称" data-index="name" />
      <a-table-column title="Slug" data-index="slug" />
      <a-table-column title="使用数量" data-index="tutorialCount" />
      <a-table-column title="热门">
        <template #default="{ record }: { record: TutorialTagListItem }">
          <a-tag :color="record.isHot ? 'blue' : 'default'">{{ record.isHot ? "热门" : "普通" }}</a-tag>
        </template>
      </a-table-column>
      <a-table-column title="状态">
        <template #default="{ record }: { record: TutorialTagListItem }">
          <a-tag :color="record.isEnabled ? 'green' : 'default'">{{ record.isEnabled ? "启用" : "禁用" }}</a-tag>
        </template>
      </a-table-column>
      <a-table-column title="排序" data-index="sortOrder" />
      <a-table-column title="操作" :width="180">
        <template #default="{ record }: { record: TutorialTagListItem }">
          <a-space>
            <a-button type="link" @click="openEdit(record)">编辑</a-button>
            <a-button type="link" @click="toggleHot(record)">{{ record.isHot ? "取消热门" : "设为热门" }}</a-button>
            <a-button type="link" @click="toggleStatus(record)">{{ record.isEnabled ? "禁用" : "启用" }}</a-button>
            <a-button danger type="link" @click="confirmDelete(record)">删除</a-button>
          </a-space>
        </template>
      </a-table-column>
    </a-table>

    <a-modal v-model:open="open" :title="editingId ? '编辑标签' : '新增标签'" :confirm-loading="saving" @ok="submit">
      <a-form layout="vertical">
        <a-form-item label="标签名称"><a-input v-model:value="form.name" /></a-form-item>
        <a-form-item label="Slug"><a-input v-model:value="form.slug" /></a-form-item>
        <a-form-item label="排序"><a-input-number v-model:value="form.sortOrder" :min="0" style="width: 100%" /></a-form-item>
        <a-form-item label="热门标签"><a-switch v-model:checked="form.isHot" /></a-form-item>
        <a-form-item label="启用"><a-switch v-model:checked="form.isEnabled" /></a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped></style>
