# Admin Business Migration Record

Date: 2026-05-23

## Goal

Use `admin-vben-template/` as the main admin frontend, absorb the existing admin business from `admin/`, and clearly separate:

- current active modules
- migrated but archived modules
- template-level files intentionally left unchanged

This record is the source of truth for what was moved, what is still active, and what has been archived for now.

## Source And Target

Primary migration source:

- `admin/apps/web-antd/src/views/admin/`
- `admin/apps/web-antd/src/components/category/`
- `admin/apps/web-antd/src/api/admin/`
- `admin/apps/web-antd/src/router/routes/modules/admin.ts`

Primary migration target:

- `admin-vben-template/apps/web-antd/src/views/admin/`
- `admin-vben-template/apps/web-antd/src/components/category/`
- `admin-vben-template/apps/web-antd/src/api/admin/`
- `admin-vben-template/apps/web-antd/src/router/routes/modules/admin.ts`

## What Was Migrated

The following business pages and related frontend code were copied into `admin-vben-template`:

- Dashboard
- Skill submission review
- Tutorial list / create / edit / preview
- Tutorial category management
- Tutorial tag management
- Learning path management
- Tutorial operation logs
- Category helper components
- Admin API wrappers and related TypeScript types

Concrete target pages now present in `admin-vben-template/apps/web-antd/src/views/admin/`:

- `DashboardPage.vue`
- `SkillSubmissionReviewPage.vue`
- `TutorialListPage.vue`
- `TutorialFormPage.vue`
- `TutorialPreviewPage.vue`
- `TutorialCategoriesPage.vue`
- `TutorialTagsPage.vue`
- `LearningPathsPage.vue`
- `TutorialOperationLogsPage.vue`

## Runtime Alignment Already Applied

To keep the migrated business usable inside the Vben template runtime, the following alignment was added:

- `admin-vben-template/apps/web-antd/src/bootstrap.ts`
  - imports `./styles/admin/legacy.css`
- `admin-vben-template/apps/web-antd/src/preferences.ts`
  - sets `defaultHomePath: '/dashboard'`

## Template-Level Files Intentionally Not Replaced

The following files remain template-owned and were intentionally preserved:

- `admin-vben-template/apps/web-antd/src/router/routes/index.ts`
  - keeps Vben route-module loading behavior
- `admin-vben-template/apps/web-antd/src/layouts/basic.vue`
  - keeps Vben layout shell
- `admin-vben-template/apps/web-antd/src/adapter/component/index.ts`
  - keeps template-side component adapter behavior

This means business pages were migrated, but the template shell was not downgraded back to the legacy admin structure.

## Current Active Scope

The current active admin mainline is:

- Dashboard
- Skill submission review
- Tutorial tag management
- Tutorial operation logs

Current menu behavior in `admin-vben-template/apps/web-antd/src/router/routes/modules/admin.ts`:

- visible:
  - `/dashboard`
  - `/skill-submissions`
  - `/tutorial-tags`
  - `/tutorial-operation-logs`
- hidden from menu but still retained in code:
  - `/tutorials`
  - `/tutorial-categories`
  - `/learning-paths`
  - tutorial create / edit / preview detail routes

## Archived But Retained

The following modules are not in the current day-to-day admin menu, but their code is preserved inside `admin-vben-template`:

- Tutorial management
  - list / create / edit / preview pages retained
  - route retained, menu hidden
- Tutorial category management
  - page retained
  - route retained, menu hidden
- Learning path management
  - page retained
  - route retained, menu hidden

Archive intent:

- do not continue daily iteration here unless the module is explicitly reopened
- do not delete the pages or APIs, because they still serve as migrated historical implementation
- if resumed later, continue from `admin-vben-template`, not from legacy `admin/`

## Explicitly Kept Active Per Current Product Direction

The following were reviewed and confirmed to stay in active scope:

- Tutorial tag management
- Tutorial operation logs

Reason:

- tags remain part of operational content governance
- operation logs remain needed for audit / traceability

## What Was Updated In This Round

This round did not only copy files. It also adjusted scope expression inside the new admin:

- updated `admin-vben-template/apps/web-antd/src/router/routes/modules/admin.ts`
  - hid tutorial management from the menu
  - hid tutorial category management from the menu
  - hid learning path management from the menu
  - kept tag management and operation logs visible
- updated `admin-vben-template/apps/web-antd/src/views/admin/DashboardPage.vue`
  - changed the workbench description to match the current active scope
  - removed quick actions pointing to archived tutorial/category flows
  - kept quick actions for Skill review, tags, and logs
- created this detailed migration / archive record

## Backend Interface Status

The admin frontend is expected to consume existing backend admin APIs under:

- `/api/admin/v1`

Already-present backend areas relevant to the current scope:

- Skill submission review APIs
- Tutorial tag APIs
- Tutorial operation log APIs

Currently archived from active frontend scope, but still backed by existing code:

- tutorial management APIs
- tutorial category APIs
- learning path APIs

## Legacy Admin Status

`admin/` is now legacy reference code.

Rules going forward:

- new admin business should land in `admin-vben-template/`
- archived modules should also be resumed in `admin-vben-template/` if reopened
- `admin/` should only be read as reference unless a separate task explicitly requires touching it

## Follow-Up Notes

Known follow-up item if the Skill review page continues development:

- align `admin-vben-template/apps/web-antd/src/api/admin/types.ts`
  with the actual backend response from
  `backend/app/modules/skill_submissions/schemas.py`
  because the frontend type still assumes some fields that backend does not currently return in the same shape
