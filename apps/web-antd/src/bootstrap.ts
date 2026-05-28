import { createApp, watchEffect } from 'vue';

import {
  Avatar,
  Button,
  Checkbox,
  DatePicker,
  Dropdown,
  Form,
  Input,
  Menu,
  Modal,
  Pagination,
  Radio,
  Segmented,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tabs,
  Tag,
} from 'ant-design-vue';

import { registerAccessDirective } from '@vben/access';
import { registerLoadingDirective } from '@vben/common-ui/es/loading';
import { preferences } from '@vben/preferences';
import { initStores } from '@vben/stores';
import '@vben/styles';
import '@vben/styles/antd';
import 'md-editor-v3/lib/style.css';

import { useTitle } from '@vueuse/core';

import { $t, setupI18n } from '#/locales';

import { initComponentAdapter } from './adapter/component';
import { initSetupVbenForm } from './adapter/form';
import App from './app.vue';
import { router } from './router';
import './styles/admin/legacy.css';

async function bootstrap(namespace: string) {
  // 初始化组件适配器
  await initComponentAdapter();

  // 初始化表单组件
  await initSetupVbenForm();

  // // 设置弹窗的默认配置
  // setDefaultModalProps({
  //   fullscreenButton: false,
  // });
  // // 设置抽屉的默认配置
  // setDefaultDrawerProps({
  //   zIndex: 1020,
  // });

  const app = createApp(App);

  const antAliasComponents = {
    'a-avatar': Avatar,
    'a-button': Button,
    'a-checkbox': Checkbox,
    'a-checkbox-group': Checkbox.Group,
    'a-date-picker': DatePicker,
    'a-dropdown': Dropdown,
    'a-form': Form,
    'a-form-item': Form.Item,
    'a-input': Input,
    'a-menu': Menu,
    'a-menu-item': Menu.Item,
    'a-modal': Modal,
    'a-pagination': Pagination,
    'a-radio': Radio,
    'a-radio-button': Radio.Button,
    'a-radio-group': Radio.Group,
    'a-segmented': Segmented,
    'a-select': Select,
    'a-select-option': Select.Option,
    'a-space': Space,
    'a-spin': Spin,
    'a-switch': Switch,
    'a-tab-pane': Tabs.TabPane,
    'a-table': Table,
    'a-table-column': Table.Column,
    'a-tabs': Tabs,
    'a-tag': Tag,
    'a-textarea': Input.TextArea,
  } as const;

  Object.entries(antAliasComponents).forEach(([name, component]) => {
    app.component(name, component);
  });

  // 注册v-loading指令
  registerLoadingDirective(app, {
    loading: 'loading', // 在这里可以自定义指令名称，也可以明确提供false表示不注册这个指令
    spinning: 'spinning',
  });

  // 国际化 i18n 配置
  await setupI18n(app);

  // 配置 pinia-tore
  await initStores(app, { namespace });

  // 安装权限指令
  registerAccessDirective(app);

  // 初始化 tippy
  const { initTippy } = await import('@vben/common-ui/es/tippy');
  initTippy(app);

  // 配置路由及路由守卫
  app.use(router);

  // 配置Motion插件
  const { MotionPlugin } = await import('@vben/plugins/motion');
  app.use(MotionPlugin);

  // 动态更新标题
  watchEffect(() => {
    if (preferences.app.dynamicTitle) {
      const routeTitle = router.currentRoute.value.meta?.title;
      const pageTitle =
        (routeTitle ? `${$t(routeTitle)} - ` : '') + preferences.app.name;
      useTitle(pageTitle);
    }
  });

  app.mount('#app');
}

export { bootstrap };
