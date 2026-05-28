<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { Modal, message } from "ant-design-vue";
import {
  createSkillCategory,
  deleteSkillCategory,
  disableSkillCategory,
  enableSkillCategory,
  getSkillCategories,
  getSkillCategoryDetail,
  getSkillCategoryList,
  getSkillCategoryStats,
  updateSkillCategory,
} from "@/api";
import { canManageCategory, categoryRoleOptions, loadCategoryAdminRole, saveCategoryAdminRole } from "@/categoryRole";
import type { CategoryAdminRole, SkillCategory, SkillCategoryPayload, SkillCategoryStats } from "@/types";
import { categoryStatusOptions } from "@/types";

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
const items = ref<SkillCategory[]>([]);
const allCategories = ref<SkillCategory[]>([]);
const editingId = ref<string | null>(null);
const stats = ref<SkillCategoryStats>({
  totalCategories: 0,
  enabledCategories: 0,
  disabledCategories: 0,
  rootCategories: 0,
  childCategories: 0,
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

const form = reactive<SkillCategoryPayload>({
  name: "",
  slug: "",
  nameEn: "",
  parentId: undefined,
  icon: "category-prompt",
  color: "#2563EB",
  description: "",
  sortOrder: 0,
  isHot: false,
  isEnabled: true,
});

const canManage = computed(() => canManageCategory(currentRole.value));
const parentOptions = computed(() =>
  allCategories.value
    .filter((item) => item.level === 1 && item.id !== editingId.value)
    .map((item) => ({
      label: item.name,
      value: item.id,
    })),
);

function validateForm() {
  if (!form.name.trim() || form.name.trim().length > 50) {
    return "分类名称需填写 1-50 个字符";
  }
  if (!form.slug.trim() || !/^[a-z0-9-]+$/.test(form.slug.trim())) {
    return "Slug 仅支持小写字母、数字和短横线";
  }
  if (form.nameEn && form.nameEn.trim().length > 80) {
    return "英文名称不能超过 80 个字符";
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
  return null;
}

async function loadItems() {
  loading.value = true;
  try {
    const [listData, statsData, fullData] = await Promise.all([
      getSkillCategoryList(
        {
          q: filters.q || undefined,
          status: filters.status,
          page: pagination.page,
          pageSize: pagination.pageSize,
        },
        currentRole.value,
      ),
      getSkillCategoryStats(currentRole.value),
      getSkillCategories(currentRole.value),
    ]);
    items.value = listData.list;
    pagination.total = listData.pagination.total;
    stats.value = statsData;
    allCategories.value = fullData;
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载 Skill 分类失败");
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  Object.assign(form, {
    name: "",
    slug: "",
    nameEn: "",
    parentId: undefined,
    icon: "category-prompt",
    color: "#2563EB",
    description: "",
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

async function openEdit(item: SkillCategory) {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能编辑分类");
    return;
  }
  try {
    const detail = await getSkillCategoryDetail(item.id, currentRole.value);
    editingId.value = detail.id;
    Object.assign(form, {
      name: detail.name,
      slug: detail.slug,
      nameEn: detail.nameEn || "",
      parentId: detail.parentId || undefined,
      icon: detail.icon,
      color: detail.color,
      description: detail.description,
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
    const payload: SkillCategoryPayload = {
      ...form,
      name: form.name.trim(),
      slug: form.slug.trim(),
      nameEn: form.nameEn?.trim() || undefined,
      description: form.description.trim(),
      parentId: form.parentId || undefined,
      icon: form.icon.trim(),
      color: form.color.trim(),
    };
    if (editingId.value) {
      await updateSkillCategory(editingId.value, payload, currentRole.value);
      message.success("分类已更新");
    } else {
      await createSkillCategory(payload, currentRole.value);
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

function submitFilters() {
  pagination.page = 1;
  void loadItems();
}

function resetFilters() {
  filters.q = "";
  filters.status = undefined;
  pagination.page = 1;
  void loadItems();
}

async function toggleStatus(item: SkillCategory) {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能修改状态");
    return;
  }
  try {
    if (item.isEnabled) {
      await disableSkillCategory(item.id, currentRole.value);
      message.success("分类已禁用");
    } else {
      await enableSkillCategory(item.id, currentRole.value);
      message.success("分类已启用");
    }
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "状态更新失败");
  }
}

function confirmDelete(item: SkillCategory) {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能删除分类");
    return;
  }
  Modal.confirm({
    title: `确认删除分类「${item.name}」？`,
    content: "如果该分类仍被 Skill 或投稿使用，后端会阻止删除。",
    okButtonProps: { danger: true },
    async onOk() {
      try {
        await deleteSkillCategory(item.id, currentRole.value);
        message.success("分类已删除");
        await loadItems();
      } catch (error) {
        message.error(error instanceof Error ? error.message : "删除失败");
      }
    },
  });
}

function handlePageChange(page: number, pageSize: number) {
  pagination.page = page;
  pagination.pageSize = pageSize;
  void loadItems();
}

watch(currentRole, (role) => {
  saveCategoryAdminRole(role);
  pagination.page = 1;
  void loadItems();
});

onMounted(() => {
  currentRole.value = loadCategoryAdminRole();
  void loadItems();
});
</script>

<template>
  <div class="page-card page-section">
    <div class="page-head">
      <div>
        <div class="page-title">Skill 分类管理</div>
        <div class="page-desc">维护 Skill 分类树，支持一级/二级分类、启用状态和排序值。</div>
      </div>
      <div class="page-actions">
        <a-select v-model:value="currentRole" style="width: 160px" :options="categoryRoleOptions" />
        <a-button type="primary" size="large" @click="openCreate">新增分类</a-button>
      </div>
    </div>

    <div class="stats-grid">
      <a-card size="small"><a-statistic title="总分类数" :value="stats.totalCategories" /></a-card>
      <a-card size="small"><a-statistic title="启用中" :value="stats.enabledCategories" /></a-card>
      <a-card size="small"><a-statistic title="一级分类" :value="stats.rootCategories" /></a-card>
      <a-card size="small"><a-statistic title="二级分类" :value="stats.childCategories" /></a-card>
    </div>

    <div class="filters-grid category-filters">
      <a-input-search
        v-model:value="filters.q"
        allow-clear
        placeholder="搜索名称 / slug / 英文名..."
        @search="submitFilters"
      />
      <a-select v-model:value="filters.status" allow-clear placeholder="全部状态" :options="categoryStatusOptions" />
      <div class="filter-actions">
        <a-button type="primary" @click="submitFilters">搜索</a-button>
        <a-button @click="resetFilters">重置</a-button>
      </div>
    </div>

    <a-table
      :loading="loading"
      :data-source="items"
      row-key="id"
      :pagination="false"
      style="margin-top: 16px"
      :scroll="{ x: 1280 }"
    >
      <a-table-column title="名称" :width="180">
        <template #default="{ record }: { record: SkillCategory }">
          <div class="name-cell">
            <span :class="['level-badge', `level-${record.level}`]">L{{ record.level }}</span>
            <span>{{ record.name }}</span>
          </div>
        </template>
      </a-table-column>
      <a-table-column title="Slug" data-index="slug" :width="140" />
      <a-table-column title="英文名" :width="140">
        <template #default="{ record }: { record: SkillCategory }">
          {{ record.nameEn || "-" }}
        </template>
      </a-table-column>
      <a-table-column title="父分类" :width="140">
        <template #default="{ record }: { record: SkillCategory }">
          {{ record.parentName || "-" }}
        </template>
      </a-table-column>
      <a-table-column title="图标" :width="90">
        <template #default="{ record }: { record: SkillCategory }">
          <img :src="`/icons/category-admin/${record.icon}.svg`" :alt="record.icon" class="category-icon" />
        </template>
      </a-table-column>
      <a-table-column title="颜色" :width="90">
        <template #default="{ record }: { record: SkillCategory }">
          <span class="color-dot" :style="{ background: record.color }" />
        </template>
      </a-table-column>
      <a-table-column title="Skill 数" data-index="skillCount" :width="90" />
      <a-table-column title="排序" data-index="sortOrder" :width="90" />
      <a-table-column title="热门" :width="90">
        <template #default="{ record }: { record: SkillCategory }">
          <a-tag :color="record.isHot ? 'gold' : 'default'">{{ record.isHot ? "热门" : "普通" }}</a-tag>
        </template>
      </a-table-column>
      <a-table-column title="状态" :width="90">
        <template #default="{ record }: { record: SkillCategory }">
          <a-tag :color="record.isEnabled ? 'green' : 'default'">{{ record.isEnabled ? "启用" : "禁用" }}</a-tag>
        </template>
      </a-table-column>
      <a-table-column title="更新时间" :width="180">
        <template #default="{ record }: { record: SkillCategory }">
          {{ new Date(record.updatedAt).toLocaleString("zh-CN") }}
        </template>
      </a-table-column>
      <a-table-column title="操作" :width="220" fixed="right">
        <template #default="{ record }: { record: SkillCategory }">
          <a-space v-if="canManage">
            <a-button type="link" @click="openEdit(record)">编辑</a-button>
            <a-button type="link" @click="toggleStatus(record)">{{ record.isEnabled ? "禁用" : "启用" }}</a-button>
            <a-button danger type="link" @click="confirmDelete(record)">删除</a-button>
          </a-space>
          <a-tag v-else color="default">只读</a-tag>
        </template>
      </a-table-column>
    </a-table>

    <div class="table-footer">
      <div class="table-summary">共 {{ pagination.total }} 个分类</div>
      <a-pagination
        :current="pagination.page"
        :page-size="pagination.pageSize"
        :total="pagination.total"
        :show-size-changer="true"
        @change="handlePageChange"
      />
    </div>

    <a-modal
      v-model:open="open"
      :title="editingId ? '编辑 Skill 分类' : '新增 Skill 分类'"
      :confirm-loading="saving"
      :ok-button-props="{ disabled: !canManage }"
      width="720px"
      @ok="submit"
    >
      <a-form layout="vertical">
        <div class="form-grid">
          <a-form-item label="分类名称" required>
            <a-input v-model:value="form.name" :maxlength="50" show-count :disabled="!canManage" />
          </a-form-item>
          <a-form-item label="Slug" required>
            <a-input v-model:value="form.slug" :disabled="!canManage" />
          </a-form-item>
          <a-form-item label="英文名称">
            <a-input v-model:value="form.nameEn" :maxlength="80" :disabled="!canManage" />
          </a-form-item>
          <a-form-item label="父分类">
            <a-select
              v-model:value="form.parentId"
              allow-clear
              placeholder="不选则为一级分类"
              :options="parentOptions"
              :disabled="!canManage"
            />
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
              </a-button>
            </div>
          </a-form-item>
          <a-form-item label="颜色">
            <a-input v-model:value="form.color" :disabled="!canManage" />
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
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.page-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 20px;
}

.category-filters {
  grid-template-columns: minmax(260px, 1fr) 180px auto;
  align-items: center;
  margin-top: 16px;
}

.name-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.level-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  padding: 0 8px;
  height: 24px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.level-1 {
  background: #dbeafe;
  color: #1d4ed8;
}

.level-2 {
  background: #dcfce7;
  color: #166534;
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
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

.icon-picker-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 48px;
  border: 1px solid rgba(226, 232, 240, 0.92);
  border-radius: 14px;
  background: #fff;
}

.icon-picker-item.active {
  border-color: #1677ff;
  background: #eff6ff;
  box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.12);
}

.icon-picker-image {
  width: 22px;
  height: 22px;
  object-fit: contain;
}
</style>
