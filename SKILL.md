---
name: tc-gui-web-skills
description: 按共享 GUI 规范和页面模式设计或检查 Web 端框架、列表、详情、对话框、抽屉和交互反馈。
---

# Web GUI 规则 Skill

**整页或新项目先运行 `scripts/init_project.py` 或接入现有同驰框架，再交付通过框架与 Ant Design 检查的实际页面。**

本 Skill 面向同驰软件 Web React 项目。优先复用匹配场景的业务组件，其次采用项目中的 Ant Design，最后按全局样式自定义，图标优先复用 Ant Design Icons，缺口按同族规则扩展业务图标，品牌视觉采用同驰软件视觉基础 0.5.2-alpha 默认亮色主题。页面模式和触发规则逐步填充。遇到待填充项时指出缺口，并沿用项目已有约定。

## 每次使用前检查更新

开始使用本 Skill 时，先运行 `python3 <本 Skill 绝对路径>/scripts/update.py`，再读取本包的规则文件。脚本使用已配置的 GitHub 仓库和现有 Git 凭据，比较远端发布标签与本地 `VERSION`。远端版本更新时，脚本先下载、核验并替换本地 Skill；收到 `UPDATED` 后，重新读取更新后的 `SKILL.md`，再继续当前任务。收到 `CURRENT` 时直接继续。

GitHub 未配置、网络或权限受限时，说明更新检查结果并使用本地版本。收到 `UPDATE_BUSY` 时，等待正在执行的更新完成后重试一次。仓库配置、打标签及推送方式见[发布与更新](references/release.md)。

## 继续完善已有 Demo

「继续完善」「跟进最新版」等请求直接触发公共实现迁移。读取已安装 Skill 的 `VERSION`，定位用户实际使用的 Demo 源码、构建目录和预览入口。即使更新脚本返回 `CURRENT`，也要核对旧项目和实际页面加载的公共实现。

旧版本或缺少版本标识时，以当前样板为迁移基准，将共享框架、查询区、列表工具栏、表格、图标和其他适用规则接入现有业务。保留业务数据、字段、路由、权限和交互。在原工程定向迁移，或在新目录用当前样板承接原业务。完成源码迁移后重新构建，打开最终交付入口，检查实际加载的版本和样式。

交付前必须使用当前 Skill 的验收脚本，传入实际入口和 `--skill-version=<本次 Skill 的 VERSION>`。常规列表追加 `--standard-list`，逐个业务入口验收。交付说明包含 Skill 版本、可打开的入口和验收结果。缺少真实源码、构建条件或入口时，明确具体缺项和交付状态。

## PRD 链接与功能覆盖

收到 PRD 链接时，先通过可用的文档连接器或浏览器读取正文。检查目录、分页、折叠章节、附表和本次范围内的引用文档。链接只打开了登录页、摘要或局部正文时，说明具体缺失章节和可读范围，继续实现已确认的部分。

修改前逐项记录「PRD 章节或表格行 → 页面／入口 → 操作 → 角色与状态条件 → 验收方式」。同时核对行内操作、批量操作、详情、异常和权限限制。图稿及文字冲突时保留来源并指出待确认项。交付前按清单逐项走查实际入口，标明已验证和受阻项。

公共规范定义布局和交互。每页独立从 PRD 确定工具栏动作，样板里的新增、导入、导出仅是示例。PRD 或用户明确要求且角色、状态满足时才提供对应入口。单据由上游生成的列表按需求核对是否允许手动新增。区分 Excel 导出、模板下载、打印、下载附件及导出记录，分别验证其入口。每个列表视图用 `--actions=<当前角色与状态下可见的左侧操作>` 实测，空工具栏传 `--actions=`。对受限角色与状态也核对禁用或隐藏规则。

## 新项目统一交付基线

用户要求绘制、生成、实现或交付 Web 页面、项目或可交互 Demo 时，默认交付「框架层＋内容层＋临时层」的完整页面。只有用户明确要求局部组件或明确省略外框时，才缩小交付范围。
1. **先复用同驰应用框架。** 新项目先运行 `python3 <本 Skill 绝对路径>/scripts/init_project.py <新的项目目录>`，在 `PROJECT_ENTRY` 打开并确认顶栏、侧栏、菜单导航和系统页签，再把业务页面挂到框架路由。现有同驰项目沿用它的框架入口及主题。
2. **再复用同驰业务组件，最后使用 Ant Design 基础组件。** 优先调用业务选择器、共享抽屉、统一确认或下载中心等已有实现；通用控件从 `antd`、`@ant-design/icons` 导入。状态下拉使用 `Select`，表格使用 `Table`，抽屉使用共享的 Ant Design `Drawer`。缺少现成组件时在 Ant Design 上组合，并沿用主题令牌。普通只读详情使用 `ReadOnlyDetailDrawer`，由标题栏右上角关闭；编辑入口留在列表操作列。
3. 运行[共享框架与验收基线](references/implementation-baseline.md)中的检查，目标是最终交给用户的入口。未通过框架和组件检查时先修复。常规列表在生成前核对已有公共样式，交付前实测 12 px 工作区外层留白、表格到结果容器两侧各 12 px、无标题的查询区、四项表格工具、48 px 表头和默认行高、无图标行操作，以及详情和编辑字段样式。宿主缺少执行依赖、生成器无法使用 React 或无法验证时，明确说明缺项和验证状态。

## 业务域入口

先从需求确定系统和本次要交付的模块，再读取[业务域配置与交付](references/business-apps.md)。同一 Skill 共享框架、主题和业务组件。业务入口声明系统、菜单组、默认路由与页面组件。常规查询优先复用 `QueryForm`，按需求配置字段和回调。实际交付入口运行 `verify:project`，传预期系统、路由和侧栏菜单。

## 跨业务域公共列表规范

新建业务 Demo 时按需求裁剪侧栏、菜单导航和默认页签，并保留共享框架。同层一级入口逐项绑定语义匹配的 Ant Design Outlined 图标。缺少合适图标时调用 `tc-design-icon-dwt`，按 Ant Design Outlined 同族规则生成 SVG，图标随菜单状态继承 `currentColor`。交付时对照相邻菜单检查可辨识度。

以下规则适用于所有业务域。框架从侧栏和页签划出的内容区负责四边各 12 px 的净留白，各窗口宽度一致。常规列表从查询区或结果区开始，复用 `ListToolbar`，左侧业务操作，右侧通用表格工具。页内标题区仅用于新增和编辑，只放任务标题。独立系统页签通过页签关闭退出。

所有业务域的常规表格列表先应用[公共列表基线](modules/content-list/pattern.schema.md#跨业务域公共基线)。详情和新增／编辑分别继承详情、表单的通用规范。页面是否包含新增、导入、导出等操作取决于业务需求和权限，启用后的区域归属与交互沿用公共规则。内容页签与表格通用工具同排时，分割线由整排容器绘制，跨满两组。新增入口只绑定对话框、抽屉或独立系统页签中的一种。每个常规列表的实际交付入口都运行 `--standard-list`；有普通详情和编辑时同时运行 `--detail-style --edit`。

列表有导入或导出时，先接入样板中的共享 `ShipmentImport`（批量导入）和 `useExportDownloads`／`DownloadCenter`（框架导出）。从业务页仅传字段、模板、校验与写入回调、导出数据及文件名。交付前点击实际页面入口，验证导入抽屉包含 Excel 模板、上传区及导入记录，导出入口直达框架「导出记录」并可下载当前业务数据。

## 审批详情抽屉

审批详情使用右侧抽屉时，遵循[审批详情抽屉公共规则](references/implementation-baseline.md#审批详情抽屉)。正文四边内距各 20 px。审批流转警告置于详情上方，状态印章位于正文右上角。当前角色可审批时，显示意见输入和吸底按钮区，红色「驳回」及绿色「通过」提交当前审批意见。交付前验证两种提交结果和已处理状态。

## 复杂业务组件

新增复杂业务组件时，沿用已确认的共用交互规则，并按业务配置字段、权限和选择模式。组件允许展示停用记录时，标注「已停用」、保留可检索性、禁用选择，并在全选时跳过。无权限记录的可见范围由业务权限规则决定。

涉及选择时，复用[业务组件专项](references/tongchi/component-guidelines.md)。涉及分页、空状态或未保存退出时，按对应的共享规范执行。

## 共享 Schema

- [基础样式](schemas/base-style.schema.md)
- [同驰流程状态标签与状态章](schemas/workflow-status.schema.md)
- [通用组件库](schemas/components.schema.md)
- [新增与编辑表单](schemas/form.schema.md)
- [Icon 风格](schemas/icon-style.schema.md)
- [同驰 Web 通用空状态](schemas/empty-state.schema.md) · 表格、内容区、浮层、异常页需要空态时读取

## 规则模块

- [框架层](modules/framework/pattern.schema.md) · [Dilemma](modules/framework/dilemma.md)
- [列表层](modules/content-list/pattern.schema.md) · [Dilemma](modules/content-list/dilemma.md)
- [详情层](modules/content-detail/pattern.schema.md) · [Dilemma](modules/content-detail/dilemma.md)
- [临时层](modules/overlay/pattern.schema.md) · [Dilemma](modules/overlay/dilemma.md)

## 匹配顺序

| 任务 | 读取与组合 |
| --- | --- |
| 新建整页 | 读取框架；主体查询多条记录时读列表，主体独立呈现单条记录时读详情；主体未明确时标明待定内容 |
| 现有页面局部调整 | 保留现有框架，读取本次改动涉及的规则 |
| 新增、编辑、查看详情 | 先按[跨模块承载规则](references/tongchi/popup-navigation-guidelines.md)选对话框、抽屉或系统内页签，再读取对应模块；详情内容同时读取详情规范 |
| 业务选择器 | 读取[业务组件专项](references/tongchi/component-guidelines.md)，涉及表格或退出确认时再读对应模块 |
| 字段校验、全局反馈 | 字段错误按 Form；操作反馈和确认按[消息专项](references/tongchi/message-guidelines.md)选型 |

接到任务后先读取[总入口 design.md](references/tongchi/design.md)，根据文档目录和上表读取本任务所需的专项，再应用已确认的规则。当前包条款覆盖同范围的历史冲突，尤其是分页显隐、快速搜索、跨页选择、批量操作、标题区、空态和普通对话框高度。历史 G03 高度单位与 XL／XXL 分档以临时层模式 Schema 为准。项目实例、历史观测和[待确认记录](references/tongchi/pending-decisions.md)用于核对。

- [空态与详情样板索引](references/design-examples/index.md)

## 跨模块组合与共用能力

先识别用户所在的业务页面及触发动作，再沿动作补齐关联模块。已有工作区的业务页接入其现有的顶部导航、侧栏和系统页签。业务模块负责业务数据、权限与动作，框架负责共用入口和跨页签状态，临时层负责浮层承载，消息专项负责反馈。各入口调用同一共用组件及其状态来源。

| 业务路径 | 模块如何联动 |
| --- | --- |
| 列表导入 | 列表打开[框架层抽屉](modules/overlay/pattern.schema.md#框架层承载) → [导入模块](modules/content-list/pattern.schema.md)处理模板、上传与记录 → 业务校验并写入 → 刷新列表并复用全局反馈 |
| 列表导出 | 列表确定导出范围和权限 → 提交任务给[框架下载中心](references/tongchi/framework-guidelines.md#框架下载中心) → 共用抽屉显示进度、取消、完成与下载 → 操作反馈按[消息专项](references/tongchi/message-guidelines.md) |
| 列表查看或审批 | 列表传递记录标识和来源 → 按[跳转规则](references/tongchi/popup-navigation-guidelines.md)打开详情抽屉或系统内页签 → 返回后按列表专项恢复筛选、页码与焦点 |
| 表单调用业务选择器 | [表单](schemas/form.schema.md)传入值和业务条件 → [业务组件](references/tongchi/component-guidelines.md)管理临时选择 → 确定后回填表单，退出保护沿用[全局确认](modules/overlay/pattern.schema.md) |

### 传递上下文与保留状态

- 入口传递当前动作需要的上下文。导出传导出范围，并通过任务标识关联进度和结果。详情传记录标识及来源。表单传当前值和业务条件，接收选择器确认的结果。共用状态由对应模块统一维护。
- 切换页签时，框架继续维护下载任务，未提交表单留在原页签。返回列表时恢复有效筛选、页码与焦点。来源记录失效时，将焦点回到仍可用的列表位置。
- 按完整路径验收一条成功路径和一条退出或异常路径。导出验证切换页签后下载和取消后移除任务。选择器验证确认回填和未保存退出。列表详情验证正常返回及来源失效后仍可继续操作。


## 内容归属

同驰基础样式维护团队视觉令牌，组件与图标 Schema 指向 Ant Design 官方规范。实现时复用项目现有的 Ant Design 主题配置；缺少令牌映射时标明待确认。模块的页面模式 Schema 维护区域结构与组件摆放。Dilemma 维护触发条件、模式变体、响应式行为与兜底。模块引用共享定义。
