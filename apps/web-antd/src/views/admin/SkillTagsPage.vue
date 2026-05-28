<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { Modal, message } from "ant-design-vue";
import { createSkillTag, deleteSkillTag, getSkillTags, updateSkillTag } from "@/api";
import { canManageCategory, categoryRoleOptions, loadCategoryAdminRole, saveCategoryAdminRole } from "@/categoryRole";
import type { CategoryAdminRole, SkillTagListItem, SkillTagType } from "@/types";
import { skillTagTypeOptions } from "@/types";

const currentRole = ref<CategoryAdminRole>("content_admin");
const open = ref(false);
const loading = ref(false);
const saving = ref(false);
const items = ref<SkillTagListItem[]>([]);
const editingId = ref<string | null>(null);

const filters = reactive<{
  type?: SkillTagType;
}>({
  type: undefined,
});

const form = reactive<{
  name: string;
  slug: string;
  type: SkillTagType;
  isEnabled: boolean;
  sortOrder: number;
}>({
  name: "",
  slug: "",
  type: "scene",
  isEnabled: true,
  sortOrder: 0,
});

const canManage = computed(() => canManageCategory(currentRole.value));

function validateForm() {
  if (!form.name.trim()) {
    return "标签名称不能为空";
  }
  if (!form.slug.trim() || !/^[a-z0-9-]+$/.test(form.slug.trim())) {
    return "Slug 仅支持小写字母、数字和短横线";
  }
  return null;
}

async function loadItems() {
  loading.value = true;
  try {
    items.value = await getSkillTags(filters.type, currentRole.value);
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载标签失败");
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能新增标签");
    return;
  }
  editingId.value = null;
  Object.assign(form, {
    name: "",
    slug: "",
    type: filters.type || "scene",
    isEnabled: true,
    sortOrder: 0,
  });
  open.value = true;
}

function openEdit(item: SkillTagListItem) {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能编辑标签");
    return;
  }
  editingId.value = item.id;
  Object.assign(form, {
    name: item.name,
    slug: item.slug,
    type: item.type,
    isEnabled: item.isEnabled,
    sortOrder: item.sortOrder,
  });
  open.value = true;
}

async function submit() {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能提交标签变更");
    return;
  }
  saving.value = true;
  try {
    const validationError = validateForm();
    if (validationError) {
      message.error(validationError);
      return;
    }
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      type: form.type,
      sortOrder: form.sortOrder,
      isEnabled: form.isEnabled,
    };
    if (editingId.value) {
      await updateSkillTag(editingId.value, payload, currentRole.value);
      message.success("标签已更新");
    } else {
      await createSkillTag(payload, currentRole.value);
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

async function toggleStatus(item: SkillTagListItem) {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能修改状态");
    return;
  }
  try {
    await updateSkillTag(
      item.id,
      {
        name: item.name,
        slug: item.slug,
        type: item.type,
        sortOrder: item.sortOrder,
        isEnabled: !item.isEnabled,
      },
      currentRole.value,
    );
    message.success(item.isEnabled ? "标签已禁用" : "标签已启用");
    await loadItems();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "状态更新失败");
  }
}

function confirmDelete(item: SkillTagListItem) {
  if (!canManage.value) {
    message.warning("当前角色只有查看权限，不能删除标签");
    return;
  }
  Modal.confirm({
    title: `确认删除标签「${item.name}」？`,
    content: "如果该标签仍被 Skill 使用，后端会阻止删除。",
    okButtonProps: { danger: true },
    async onOk() {
      try {
        await deleteSkillTag(item.id, currentRole.value);
        message.success("标签已删除");
        await loadItems();
      } catch (error) {
        message.error(error instanceof Error ? error.message : "删除失败");
      }
    },
  });
}

watch(currentRole, (role) => {
  saveCategoryAdminRole(role);
  void loadItems();
});

watch(
  () => filters.type,
  () => {
    void loadItems();
  },
);

onMounted(() => {
  currentRole.value = loadCategoryAdminRole();
  void loadItems();
});
</script>

<template>
  <div class="page-card page-section">
    <div class="page-head">
      <div>
        <div class="page-title">Skill 标签管理</div>
        <div class="page-desc">管理 Skill 的场景标签和类型标签，不包含已移除的模型维度。</div>
      </div>
      <div class="page-actions">
        <a-select v-model:value="currentRole" style="width: 160px" :options="categoryRoleOptions" />
        <a-button type="primary" size="large" @click="openCreate">新增标签</a-button>
      </div>
    </div>

    <div class="filters-grid tag-filters">
      <a-select v-model:value="filters.type" allow-clear placeholder="全部标签类型" :options="skillTagTypeOptions" />
      <div class="filter-actions">
        <a-button @click="filters.type = undefined">重置</a-button>
      </div>
    </div>

    <a-table :loading="loading" :data-source="items" row-key="id" :pagination="false" style="margin-top: 16px">
      <a-table-column title="标签名称" data-index="name" />
      <a-table-column title="Slug" data-index="slug" />
      <a-table-column title="标签类型" :width="120">
        <template #default="{ record }: { record: SkillTagListItem }">
          <a-tag :color="record.type === 'scene' ? 'blue' : 'purple'">{{ record.type === "scene" ? "场景" : "类型" }}</a-tag>
        </template>
      </a-table-column>
      <a-table-column title="使用数量" data-index="skillCount" :width="100" />
      <a-table-column title="状态" :width="100">
        <template #default="{ record }: { record: SkillTagListItem }">
          <a-tag :color="record.isEnabled ? 'green' : 'default'">{{ record.isEnabled ? "启用" : "禁用" }}</a-tag>
        </template>
      </a-table-column>
      <a-table-column title="排序" data-index="sortOrder" :width="90" />
      <a-table-column title="更新时间" :width="180">
        <template #default="{ record }: { record: SkillTagListItem }">
          {{ new Date(record.updatedAt).toLocaleString("zh-CN") }}
        </template>
      </a-table-column>
      <a-table-column title="操作" :width="180">
        <template #default="{ record }: { record: SkillTagListItem }">
          <a-space v-if="canManage">
            <a-button type="link" @click="openEdit(record)">编辑</a-button>
            <a-button type="link" @click="toggleStatus(record)">{{ record.isEnabled ? "禁用" : "启用" }}</a-button>
            <a-button danger type="link" @click="confirmDelete(record)">删除</a-button>
          </a-space>
          <a-tag v-else color="default">只读</a-tag>
        </template>
      </a-table-column>
    </a-table>

    <a-modal v-model:open="open" :title="editingId ? '编辑 Skill 标签' : '新增 Skill 标签'" :confirm-loading="saving" @ok="submit">
      <a-form layout="vertical">
        <a-form-item label="标签名称" required><a-input v-model:value="form.name" /></a-form-item>
        <a-form-item label="Slug" required><a-input v-model:value="form.slug" /></a-form-item>
        <a-form-item label="标签类型" required>
          <a-select v-model:value="form.type" :options="skillTagTypeOptions" :disabled="!canManage" />
        </a-form-item>
        <a-form-item label="排序"><a-input-number v-model:value="form.sortOrder" :min="0" style="width: 100%" /></a-form-item>
        <a-form-item label="启用"><a-switch v-model:checked="form.isEnabled" /></a-form-item>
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

.tag-filters {
  grid-template-columns: 220px auto;
  align-items: center;
  margin-top: 16px;
}
</style>
