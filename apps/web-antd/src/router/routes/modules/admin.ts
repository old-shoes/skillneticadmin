import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:layout-dashboard',
      order: -1,
      title: '后台管理',
    },
    name: 'AdminRoot',
    path: '/admin',
    redirect: '/admin/dashboard',
    children: [
      {
        component: () => import('#/views/admin/DashboardPage.vue'),
        meta: {
          affixTab: true,
          icon: 'lucide:layout-dashboard',
          title: '工作台',
        },
        name: 'AdminDashboard',
        path: '/admin/dashboard',
      },
      {
        component: () => import('#/views/admin/SkillLibraryPage.vue'),
        meta: {
          icon: 'lucide:boxes',
          title: 'Skill 库',
        },
        name: 'AdminSkillLibrary',
        path: '/admin/skills',
      },
      {
        component: () => import('#/views/admin/SkillUploadPage.vue'),
        meta: {
          icon: 'lucide:upload',
          title: '上传 Skill',
        },
        name: 'AdminSkillUpload',
        path: '/admin/skills/upload',
      },
      {
        component: () => import('#/views/admin/SkillCategoriesPage.vue'),
        meta: {
          icon: 'lucide:folders-tree',
          title: 'Skill 分类',
        },
        name: 'AdminSkillCategories',
        path: '/admin/skill-categories',
      },
      {
        component: () => import('#/views/admin/SkillTagsPage.vue'),
        meta: {
          icon: 'lucide:tags',
          title: 'Skill 标签',
        },
        name: 'AdminSkillTags',
        path: '/admin/skill-tags',
      },
      {
        component: () => import('#/views/admin/GithubSkillImportsPage.vue'),
        meta: {
          icon: 'lucide:github',
          title: 'GitHub 收录',
        },
        name: 'AdminGithubSkillImports',
        path: '/admin/github-skill-imports',
      },
      {
        component: () => import('#/views/admin/UserManagementPage.vue'),
        meta: {
          icon: 'lucide:users',
          title: '用户管理',
        },
        name: 'AdminUsers',
        path: '/admin/users',
      },
      {
        component: () => import('#/views/admin/PointLogsPage.vue'),
        meta: {
          icon: 'lucide:coins',
          title: '积分日志',
        },
        name: 'AdminPoints',
        path: '/admin/points',
      },
      {
        component: () => import('#/views/admin/HelpPostsPage.vue'),
        meta: {
          icon: 'lucide:messages-square',
          title: '求助帖',
        },
        name: 'AdminHelpPosts',
        path: '/admin/help-posts',
      },
      {
        component: () => import('#/views/admin/NotificationsPage.vue'),
        meta: {
          icon: 'lucide:bell-ring',
          title: '通知中心',
        },
        name: 'AdminNotifications',
        path: '/admin/notifications',
      },
      {
        component: () => import('#/views/admin/SkillSubmissionReviewPage.vue'),
        meta: {
          icon: 'lucide:shield-check',
          title: 'Skill 审核',
        },
        name: 'AdminSkillSubmissions',
        path: '/admin/skill-submissions',
      },
      {
        component: () => import('#/views/admin/AdminOperationLogsPage.vue'),
        meta: {
          icon: 'lucide:logs',
          title: '操作日志',
        },
        name: 'AdminOperationLogs',
        path: '/admin/operation-logs',
      },
      {
        component: () => import('#/views/admin/TutorialListPage.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:book-open-text',
          title: '教程管理（已归档）',
        },
        name: 'AdminTutorialList',
        path: '/admin/tutorials',
      },
      {
        component: () => import('#/views/admin/TutorialFormPage.vue'),
        meta: {
          activePath: '/admin/tutorials',
          hideInMenu: true,
          title: '新增教程',
        },
        name: 'AdminTutorialCreate',
        path: '/admin/tutorials/create',
      },
      {
        component: () => import('#/views/admin/TutorialFormPage.vue'),
        meta: {
          activePath: '/admin/tutorials',
          hideInMenu: true,
          title: '编辑教程',
        },
        name: 'AdminTutorialEdit',
        path: '/admin/tutorials/:id/edit',
      },
      {
        component: () => import('#/views/admin/TutorialPreviewPage.vue'),
        meta: {
          activePath: '/admin/tutorials',
          hideInMenu: true,
          title: '预览教程',
        },
        name: 'AdminTutorialPreview',
        path: '/admin/tutorials/:id/preview',
      },
      {
        component: () => import('#/views/admin/TutorialCategoriesPage.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:folders',
          title: '分类管理（已归档）',
        },
        name: 'AdminTutorialCategories',
        path: '/admin/tutorial-categories',
      },
      {
        component: () => import('#/views/admin/TutorialTagsPage.vue'),
        meta: {
          icon: 'lucide:tags',
          title: '标签管理',
        },
        name: 'AdminTutorialTags',
        path: '/admin/tutorial-tags',
      },
      {
        component: () => import('#/views/admin/LearningPathsPage.vue'),
        meta: {
          hideInMenu: true,
          icon: 'lucide:route',
          title: '学习路径（已归档）',
        },
        name: 'AdminLearningPaths',
        path: '/admin/learning-paths',
      },
    ],
  },
];

export default routes;
