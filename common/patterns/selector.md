# 业务选择器

按 [业务组件专项](../component-guidelines.md#business-components) 选择模式，按 [字段映射](selector-field-mapping.md) 配置业务字段，按 [浮层规范](overlay.md) 和 [消息规范](../interaction.md) 验收。可运行入口见 [选择器样板](../../assets/tongchi-web-starter/selectors.html)。

## 人员及组织来源选择

共享 `PersonnelInput` 联动现有 Picker，按业务的用户、用户组、角色、部门、职位五类来源打开对应选择器，使用稳定选择记录、确认回填及未保存退出。样板人员和组织为示例，业务必须从真实权限系统取得数据；不得仅用文本输入表示已完成选人交互。验证各实际启用来源，切换来源时清理失效选中，取消保留原值，确认后实际字段回填；只读时仅展示值。
