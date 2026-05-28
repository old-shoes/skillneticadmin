<script setup lang="ts">
import type { CategoryAdminRole } from "@/types";

defineProps<{
  role: CategoryAdminRole;
  canManage: boolean;
}>();
</script>

<template>
  <div class="page-card page-section">
    <div class="side-title">使用说明</div>
    <ul class="help-list">
      <li>分类用于对教程内容进行归类。</li>
      <li>排序值越小，前台展示越靠前。</li>
      <li>禁用的分类不会在前台显示。</li>
      <li>删除分类前请确认分类下没有教程。</li>
      <li>当前角色：{{ role }}{{ canManage ? "，可管理分类" : "，当前为只读模式" }}</li>
    </ul>
  </div>
</template>

<style scoped>
.side-title {
  font-size: 18px;
  font-weight: 700;
}

.help-list {
  margin: 18px 0 0;
  padding-left: 18px;
  color: #475569;
  line-height: 1.8;
}
</style>
