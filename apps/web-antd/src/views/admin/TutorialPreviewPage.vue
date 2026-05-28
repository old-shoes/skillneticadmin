<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { marked } from "marked";
import { message } from "ant-design-vue";
import { getAdminTutorialDetail, publishAdminTutorial } from "@/api";
import type { TutorialDetail } from "@/types";

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const detail = ref<TutorialDetail | null>(null);

const html = computed(() => marked.parse(detail.value?.contentMarkdown || "") as string);

async function loadDetail() {
  loading.value = true;
  try {
    detail.value = await getAdminTutorialDetail(route.params.id as string);
  } catch (error) {
    message.error(error instanceof Error ? error.message : "加载预览失败");
  } finally {
    loading.value = false;
  }
}

async function publishCurrentTutorial() {
  try {
    await publishAdminTutorial(route.params.id as string);
    message.success("教程已发布");
    await loadDetail();
  } catch (error) {
    message.error(error instanceof Error ? error.message : "发布失败");
  }
}

onMounted(() => {
  void loadDetail();
});
</script>

<template>
  <div class="page-card preview-page">
    <div class="preview-top">
      <div>
        <div class="preview-title">预览教程</div>
        <div class="preview-desc">预览模式：仅供后台查看，未发布的内容不会对外展示。</div>
      </div>
      <a-space>
        <a-button @click="router.back()">返回编辑</a-button>
        <a-button type="primary" @click="router.push(`/tutorials/${route.params.id}/edit`)">前往编辑</a-button>
        <a-button v-if="detail?.status !== 'published'" type="primary" ghost @click="publishCurrentTutorial">发布</a-button>
      </a-space>
    </div>

    <a-spin :spinning="loading">
      <div v-if="detail" class="preview-article">
        <div class="preview-tags">
          <a-tag color="blue">{{ detail.status }}</a-tag>
          <a-tag v-if="detail.isBeginner" color="cyan">新手友好</a-tag>
        </div>
        <h1>{{ detail.title }}</h1>
        <p class="summary">{{ detail.summary }}</p>
        <div class="meta">
          <span>{{ detail.readTimeMinutes }} 分钟阅读</span>
          <span>{{ detail.publishedAt ? new Date(detail.publishedAt).toLocaleDateString("zh-CN") : "未发布" }}</span>
        </div>
        <div class="article-html" v-html="html" />
      </div>
    </a-spin>
  </div>
</template>

<style scoped>
.preview-page {
  padding: 24px;
}

.preview-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
}

.preview-title {
  font-size: 28px;
  font-weight: 700;
}

.preview-desc {
  margin-top: 6px;
  color: #64748b;
}

.preview-tags {
  display: flex;
  gap: 8px;
}

.preview-article h1 {
  margin-top: 16px;
  margin-bottom: 12px;
  font-size: 42px;
  line-height: 1.2;
}

.summary {
  font-size: 16px;
  line-height: 1.9;
  color: #64748b;
}

.meta {
  display: flex;
  gap: 20px;
  margin-top: 16px;
  color: #94a3b8;
}

.article-html {
  margin-top: 28px;
  color: #334155;
  line-height: 1.9;
}

.article-html :deep(h2) {
  margin-top: 32px;
  margin-bottom: 12px;
  font-size: 30px;
  color: #0f172a;
}

.article-html :deep(h3) {
  margin-top: 20px;
  margin-bottom: 10px;
  font-size: 22px;
  color: #0f172a;
}

.article-html :deep(blockquote) {
  margin: 20px 0;
  padding: 16px 18px;
  border-left: 4px solid #2563eb;
  border-radius: 12px;
  background: #eff6ff;
}
</style>
