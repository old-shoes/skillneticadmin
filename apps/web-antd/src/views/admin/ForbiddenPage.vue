<template>
  <div class="status-page">
    <div class="status-code">403</div>
    <h1>没有访问权限</h1>
    <p>当前账号没有访问这个后台页面的权限。后续接入权限体系后，这里会展示真实权限结果。</p>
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
  color: #faad14;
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
