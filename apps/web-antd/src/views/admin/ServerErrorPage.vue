<template>
  <div class="status-page">
    <div class="status-code">500</div>
    <h1>页面发生错误</h1>
    <p>后台页面加载时出现异常。你可以返回工作台后重试，后续接入更完整异常体系时会补充错误细节。</p>
    <a-button type="primary" href="/">返回工作台</a-button>
  </div>
</template>

<style scoped>
.status-page {
  min-height: 60vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
}

.status-code {
  font-size: 72px;
  font-weight: 800;
  line-height: 1;
  color: #ff4d4f;
}

h1 {
  margin: 0;
  font-size: 32px;
  color: #0f172a;
}

p {
  max-width: 520px;
  margin: 0 0 8px;
  color: #64748b;
  line-height: 1.8;
}
</style>
