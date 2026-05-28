<template>
  <div class="status-page">
    <div class="status-code">404</div>
    <h1>页面不存在</h1>
    <p>当前访问的后台页面不存在，可能是地址错误，或该页面尚未开放。</p>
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
  color: #1677ff;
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
