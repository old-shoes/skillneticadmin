<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { Modal, message } from "ant-design-vue";
import {
  createTutorialCategory,
  deleteTutorialCategory,
  disableTutorialCategory,
  enableTutorialCategory,
  getTutorialCategoryDetail,
  getTutorialCategoryList,
  getTutorialCategoryStats,
  sortTutorialCategories,
  updateTutorialCategory,
} from "@/api";
import { canManageCategory, categoryRoleOptions, loadCategoryAdminRole, saveCategoryAdminRole } from "@/categoryRole";
import CategoryFormModal from "@/components/category/CategoryFormModal.vue";
import CategoryHelpCard from "@/components/category/CategoryHelpCard.vue";
import CategorySearchForm from "@/components/category/CategorySearchForm.vue";
import CategorySortPanel from "@/components/category/CategorySortPanel.vue";
import CategoryStatsCard from "@/components/category/CategoryStatsCard.vue";
import CategoryTable from "@/components/category/CategoryTable.vue";
import type {
  CategoryAdminRole,
  TutorialCategory,
  TutorialCategoryPayload,
  TutorialCategoryStats,
} from "@/types";
import {
  categoryGroupOptions,
  categorySceneOptions,
  categoryStatusOptions,
  difficultyOptions,
} from "@/types";

const iconOptions = [
  "category-prompt",
  "category-tools",
  "category-workflow",
  "category-industry",
  "category-automation",
  "category-data",
  "category-programming",
  "category-ai-drawing",
  "category-office",
  "category-learning",
];

const currentRole = ref<CategoryAdminRole>("content_admin");
const open = ref(false);
const loading = ref(false);
const saving = ref(false);
const sortSaving = ref(false);
const items = ref<TutorialCategory[]>([]);
const sortItems = ref<TutorialCategory[]>([]);
const editingId = ref<string | null>(null);
const draggingIndex = ref<number | null>(null);
const dragOverIndex = ref<number | null>(null);
const stats = ref<TutorialCategoryStats>({
  totalCategories: 0,
  enabledCategories: 0,
  disabledCategories: 0,
  totalTutorials: 0,
});
const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
});

const filters = reactive<{
  q: string;
  status?: "enabled" | "disabled";
}>({
  q: "",
  status: undefined,
});

const form = reactive<TutorialCategoryPayload>({
  name: "",
  slug: "",
  icon: "category-prompt",
  color: "#2563EB",
  description: "",
  group: undefined,
  scene: undefined,
  difficulty: undefined,
  sortOrder: 0,
  isHot: false,
  isEnabled: true,
});

const canManage = computed(() => canManageCategory(currentRole.value));
const sortPreview = computed(() =>
  [...sortItems.value].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
);

function validateForm() {
  if (!form.name.trim() || form.name.trim().length < 2 || form.name.trim().length > 20) {
    return "分类名称需填写 2-20 个字符";
  }
  if (!form.slug.trim() || !/^[a-z0-9-]+$/.test(form.slug.trim())) {
    return "Slug 仅支持小写字母、数字和短横线";
  }
  if (!form.icon.trim()) {
    return "请选择分类图标";
  }
  if (!/^#([0-9a-fA-F]{6})$/.test(form.color.trim())) {
    return "颜色需使用 #RRGGBB 格式";
  }
  if ((form.description || "").length > 255) {
    return "描述不能超过 255 个字符";
  }
  if (form.sortOrder < 0) {
    return "排序值不能小于 0";
  }
  return null;
}

async function loadItems() {
  loading.value = true;
  try {
    const [listData, statsData, fullList] = await Promise.all([
      getTutorialCategoryList(
        {
          q: filters.q || undefined,
          status: filters.status,
          page: pagination.page,
          pageSize: pagination.pageSize,
        },
        currentRole.value,
      ),
      getTutorialCategoryStats(currentRole.value),
      getTutorialCategoryList({ page: 1, pageSize: 100 }, currentRole.value),
    ]);
    items.value = listData.list;
    pagination.total = listData.pagination.total;
    stats.value = statsData;
    sortItems.value = fullList.list;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载分类失败");
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  Object.assign(form, {
    name: "",
    slug: "",
    icon: "category-prompt",
    color: "#2563EB",
    description: "",
    group: undefined,
    scene: undefined,
    difficulty: undefined,
    sortOrder: 0,
    isHot: false,
    isEnabled: true,
  });
}

function openCreate() {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能新增分类");
    return;
  }
  editingId.value = null;
  resetForm();
  open.value = true;
}

async function openEdit(item: TutorialCategory) {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能编辑分类");
    return;
  }
  try {
    const detail = await getTutorialCategoryDetail(item.id, currentRole.value);
    editingId.value = detail.id;
    Object.assign(form, {
      name: detail.name,
      slug: detail.slug,
      icon: detail.icon,
      color: detail.color,
      description: detail.description,
      group: detail.group || undefined,
      scene: detail.scene || undefined,
      difficulty: detail.difficulty || undefined,
      sortOrder: detail.sortOrder,
      isHot: detail.isHot,
      isEnabled: detail.isEnabled,
    });
    open.value = true;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载分类详情失败");
  }
}

async function submit() {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能提交分类变更");
    return;
  }
  saving.value = true;
  try {
    const validationError = validateForm();
    if (validationError) {
      message.error(validationError);
      return;
    }
    if (editingId.value) {
      await updateTutorialCategory(editingId.value, form, currentRole.value);
      message.success("分类已更新");
    } else {
      await createTutorialCategory(form, currentRole.value);
      message.success("分类已创建");
    }
    open.value = false;
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "保存失败");
  } finally {
    saving.value = false;
  }
}

function resetFilters() {
  filters.q = "";
  filters.status = undefined;
  pagination.page = 1;
  void loadItems();
}

function submitFilters() {
  pagination.page = 1;
  void loadItems();
}

function moveSortItem(index: number, direction: -1 | 1) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= sortItems.value.length) {
    return;
  }
  const next = [...sortPreview.value];
  const current = next[index];
  const target = next[nextIndex];
  if (!current || !target) {
    return;
  }
  next[index] = target;
  next[nextIndex] = current;
  sortItems.value = next.map((item, order) => ({ ...item, sortOrder: order + 1 }));
}

function onSortDragStart(index: number) {
  if (!canManage.value) {
    return;
  }
  draggingIndex.value = index;
  dragOverIndex.value = index;
}

function onSortDragEnter(index: number) {
  if (!canManage.value || draggingIndex.value === null) {
    return;
  }
  dragOverIndex.value = index;
}

function onSortDrop(index: number) {
  if (!canManage.value || draggingIndex.value === null || draggingIndex.value === index) {
    draggingIndex.value = null;
    dragOverIndex.value = null;
    return;
  }
  const next = [...sortPreview.value];
  const [moved] = next.splice(draggingIndex.value, 1);
  if (!moved) {
    resetDragState();
    return;
  }
  next.splice(index, 0, moved);
  sortItems.value = next.map((item, order) => ({ ...item, sortOrder: order + 1 }));
  draggingIndex.value = null;
  dragOverIndex.value = null;
}

function resetDragState() {
  draggingIndex.value = null;
  dragOverIndex.value = null;
}

async function saveSort() {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能保存排序");
    return;
  }
  sortSaving.value = true;
  try {
    await sortTutorialCategories(
      sortPreview.value.map((item) => ({ id: item.id, sortOrder: item.sortOrder })),
      currentRole.value,
    );
    message.success("分类排序已保存");
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "保存排序失败");
  } finally {
    sortSaving.value = false;
  }
}

function confirmDelete(item: TutorialCategory) {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能删除分类");
    return;
  }
  Modal.confirm({
    title: `确认删除分类「${item.name}」？`,
    content: "删除分类前请确认该分类下没有教程。",
    okButtonProps: { danger: true },
    async onOk() {
      try {
        await deleteTutorialCategory(item.id, currentRole.value);
        message.success("分类已删除");
        await loadItems();
      } catch (error) {
        message.error(error instanceof Error ? error.message : "删除失败");
      }
    },
  });
}

function confirmToggle(item: TutorialCategory) {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能切换分类状态");
    return;
  }
  const nextEnabled = !item.isEnabled;
  Modal.confirm({
    title: nextEnabled ? `确认启用分类「${item.name}」？` : `确认禁用分类「${item.name}」？`,
    content: nextEnabled ? "启用后该分类会重新在前台显示。" : "禁用后该分类不会在前台显示。",
    okButtonProps: nextEnabled ? undefined : { danger: true },
    async onOk() {
      try {
        if (nextEnabled) {
          await enableTutorialCategory(item.id, currentRole.value);
          message.success("分类已启用");
        } else {
          await disableTutorialCategory(item.id, currentRole.value);
          message.success("分类已禁用");
        }
        await loadItems();
      } catch (error) {
        message.error(error instanceof Error ? error.message : "状态更新失败");
      }
    },
  });
}

function onPageChange(page: number, pageSize: number) {
  pagination.page = page;
  pagination.pageSize = pageSize;
  void loadItems();
}

watch(currentRole, (role) => {
  saveCategoryAdminRole(role);
  open.value = false;
  pagination.page = 1;
  resetDragState();
  void loadItems();
});

onMounted(() => {
  currentRole.value = loadCategoryAdminRole();
  void loadItems();
});
</script>

<template>
  <div class="category-page">
    <div class="page-card page-section category-main">
      <div class="page-head">
        <div>
          <div class="page-title">分类管理</div>
          <div class="page-desc">管理教程分类，支持新增、编辑、删除、排序、启用和禁用。</div>
        </div>
        <div class="page-actions">
          <a-select v-model:value="currentRole" :options="categoryRoleOptions" class="role-select" />
          <a-button type="primary" size="large" :disabled="!canManage" @click="openCreate">新增分类</a-button>
        </div>
      </div>

      <CategorySearchForm
        :q="filters.q"
        :status="filters.status"
        :status-options="categoryStatusOptions"
        @update:q="filters.q = $event"
        @update:status="filters.status = $event"
        @search="submitFilters"
        @reset="resetFilters"
      />

      <CategoryTable
        :items="items"
        :loading="loading"
        :page="pagination.page"
        :page-size="pagination.pageSize"
        :total="pagination.total"
        :can-manage="canManage"
        :category-group-options="categoryGroupOptions"
        :category-scene-options="categorySceneOptions"
        :difficulty-options="difficultyOptions"
        @edit="openEdit"
        @toggle="confirmToggle"
        @delete="confirmDelete"
        @page-change="onPageChange"
      />
    </div>

    <div class="category-side">
      <CategoryStatsCard :stats="stats" />
      <CategorySortPanel
        :items="sortPreview"
        :sort-saving="sortSaving"
        :can-manage="canManage"
        :dragging-index="draggingIndex"
        :drag-over-index="dragOverIndex"
        @save="saveSort"
        @move="moveSortItem"
        @dragstart="onSortDragStart"
        @dragenter="onSortDragEnter"
        @drop="onSortDrop"
        @dragend="resetDragState"
      />
      <CategoryHelpCard :role="currentRole" :can-manage="canManage" />
    </div>

    <CategoryFormModal
      :open="open"
      :editing-id="editingId"
      :saving="saving"
      :can-manage="canManage"
      :role="currentRole"
      :form="form"
      :icon-options="iconOptions"
      :category-group-options="categoryGroupOptions"
      :category-scene-options="categorySceneOptions"
      :difficulty-options="difficultyOptions"
      @update:open="open = $event"
      @submit="submit"
    />
  </div>
</template>

<style scoped>
.category-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 20px;
}

.category-main {
  min-width: 0;
}

.category-side {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.page-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.role-select {
  width: 160px;
}
</style>
