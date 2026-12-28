# 公共规范入口

所有子系统共用本目录。用户明确确认的现行规则优先；业务专项只限定对应业务。视觉、结构、触发、组件规格按以下归属单点维护。历史观测和待确认项参见 [确认记录](../references/pending-decisions-source.md)，它们不自行成为强制规则。具体来源及旧文档完整内容在 [_source](../_source/README.md)。

| 任务 | 必读专项 |
| --- | --- |
| 所有页面 | [视觉基础](visual-foundation.md)、[布局](layout.md)、[组件](components.md)、[图标](icon-style.md)、[状态与空态](states.md) |
| 框架 | [框架](framework.md)、[导航](patterns/navigation-shell.md)、[页签](patterns/system-tabs.md)、[框架触发与边界](framework-interaction.md) |
| 列表和表格 | [列表](patterns/list.md)、[列表规格](patterns/list-guidelines.md)、[列表交互](patterns/list-interaction.md) |
| 列表变体 | [左右分栏](patterns/split-layout.md)、[配置列表](patterns/configuration-list.md)、[流程列表](patterns/workflow-list.md)、[变更对照](patterns/change-comparison.md) |
| 详情 | [详情](patterns/detail.md)、[详情交互](patterns/detail-interaction.md)、[审批详情](patterns/approval-detail.md)、[流程状态](patterns/workflow-status.md) |
| 新增与编辑 | [表单](patterns/form.md)、[对话框抽屉](patterns/overlay.md)、[承载及跳转](patterns/overlay-guidelines.md)、[浮层交互](patterns/overlay-interaction.md)、[表单设计器](patterns/form-designer.md) |
| 选择器 | [选择器](patterns/selector.md)、[业务组件规格](component-guidelines.md)、[字段映射](patterns/selector-field-mapping.md) |
| 操作反馈 | [交互与消息](interaction.md) |
| 工作台 | [任务与消息摘要](patterns/workbench.md)、[框架](framework.md) |
| 导入导出 | [列表](patterns/list.md)、[下载中心](patterns/download-center.md)、[接入业务](../workflows/integrate-business.md) |

公共规范约束页面呈现与交互，产品原 PRD 和已确认业务功能决定业务功能。规范内带业务名称的样板只适用于相应场景。完整工作流见 [workflows](../workflows/README.md)；可运行共享实现见 [Demo 索引](../demos/index.md)。

## 反馈归类与维护
按规则适用范围归类，反馈人所属系统仅记录为案例来源。跨业务行为在公共规范定义一次，由共享组件实现、公共脚本验证。业务线链接公共规则，仅补充有原始需求依据的字段、权限、流程和例外。关联数据不改变主系统归属。需求与现有页面冲突时记录差异，无法判定先询问。
