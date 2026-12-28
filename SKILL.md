---
name: tc-gui-web-skills
description: 按同驰共享 GUI 规范和业务页面模式生成、修改、迁移和验收 Web React Demo，包括框架、列表、详情、表单、对话框、抽屉和工作台。
---

# 同驰 Web GUI Skill

执行[公共导出验收](common/patterns/download-center.md)，打包必须运行 export-policy-check.cjs。业务脚本必须实测适用的下载与权限分支，模拟结果不得代替真实集成验收。

所有业务必须执行原始 PRD 独立复核、业务数据隔离、关联数据动态联动及跨业务反向验收。先重读原文再对照清单，不能根据清单倒推归属。正文与清单冲突须暂停并询问。关联方只在指定范围加载，系统或菜单变更时清除旧选择，按系统与菜单重新加载候选并回填。核对切回、刷新、错误路由、无匹配数据、取消及保存。禁止复用其他系统的字段、操作、权限或模拟数据。

所属系统（编码和名称）与本次需求必填，所属模块和关联业务系统选填。未填、保留占位符或与 PRD、现有项目归属冲突时，暂停并询问，禁止猜测或默认选择样板系统。关联业务系统仅用于需求明确的数据与交互，不改变主系统、菜单归属或默认入口。

所有业务新建、修改、改版和迁移，开工前逐页只读对照现有页面与原始需求，登记 basis、baseline、queries、headers、actions、rowActions，明确复用布局与组件。禁止自增字段或套用无关布局。复用 QueryForm、StandardTable，左标签查询项最小 350px、最多 5 列，空值显示 -，保留 0 和 false，操作列相邻文本间距 12px。强制运行 page-contract.cjs 逐页核对多宽度布局、字段、空值、操作及原页面交互，源码、构建与解压结果都要通过。未验证不得宣称通过。

所有业务新建、修改、改版、迁移必须执行[业务入口与交付强制验收](workflows/business-delivery.md)。先核对原始需求、业务、角色、系统、路由、菜单、页签、复用清单及版本。多份 PRD 必须逐份登记 sources 与 coverage，按版本合并，保留每条来源与测试编号。缺失、未验证、来源不一致均阻断正式交付。初始化必须指定 --app 和 --plan。禁止回退到 TMS 等无关样板。根 index.html 与目标业务一致。执行 scripts/package_demo.py，分别实测源码、构建、ZIP 解压入口及实际预览；逐项复核 PRD、权限、字段、数据和操作。版本冲突、未验证或内容不符时禁止正式交付，预览须明确标识。


适用于所有业务线 Demo 的新建、增量修改、改版和迁移。使用 [统一系统提示词](SYSTEM-PROMPT.md) 作为所有产品的统一入口。[四种场景提示词](PRODUCT-PROMPTS.md)可独立复制，均加载同版统一入口和完整规则。每次开工先完成下方版本检查，再读取安装目录内同版的[完整执行规则](EXECUTION-RULES.md)并执行。优先复用业务组件，其次使用 Ant Design，最后才允许自定义。开工前核对已有同类页面、共享框架及组件。仅当前两级均无法满足需求时，记录缺口及选型依据，按同驰主题和交互规范自定义并实测。工作台任务和消息默认各展示当前分类前 5 条，不足 5 条按实际数量显示。

## 开工前

1. 运行 `python3 <本 Skill 绝对路径>/scripts/update.py`。收到 UPDATED 重新读取本 Skill 和系统提示词。收到 CURRENT 继续；收到 UPDATE_BUSY 等待后重试一次。核对实际加载路径和 VERSION。检查失败或持续忙碌时说明原因及本地版本，不得宣称已加载最新版。更新与发布见 [release](references/release.md)。
2. 读取 [需求解析与复用前置](workflows/analyze-requirements.md)。先解析 PRD、HTML 或需求链接，走查现有页面，建立功能、权限、状态、入口及结果的覆盖清单和组件复用清单。产品原业务及明确需求决定功能，Demo 是设计交互和实现参考。
3. 按 [公共规范入口](common/index.md) 加载所有页面必读规则和适用页面模式，再按 [业务线索引](business-lines/index.md) 读取对应业务。明确每个入口的承载、共用组件及例外，缺少依据的业务项记录待核实。已确认现行公共规则优先于历史观测；发现冲突以对应专项及用户确认范围核对。

## 实现

- 整页新建执行 [新建流程](workflows/new-page.md)，先运行 `scripts/init_project.py` 或接入已有同驰框架；复用共享业务组件、Ant Design 与现有主题。默认提供框架层、内容层和临时层完整页面。
- 修改执行 [修改流程](workflows/modify-page.md)，改版执行 [改版流程](workflows/redesign-page.md)，继续完善或版本迁移执行 [迁移流程](workflows/migrate-page.md)。
- 跨模块及业务配置读取 [接入业务](workflows/integrate-business.md)，优先使用 [标准 Demo 及共享实现](demos/index.md)。业务按钮由需求与权限确定，单个新增入口仅打开一种承载。

## 验收及交付

必须从实际交付 URL 逐项执行 [验收流程](workflows/verify-and-deliver.md)，覆盖功能、权限、数据及实际布局，常规列表执行 `--standard-list` 与 `--actions=`、适用详情编辑专项及 `--skill-version=<VERSION>`。验证真实工作区净留白、表体和分页、表单、浮层及每个可达业务入口；有数据与空态、宽窄视口均需验收。发现偏差先修复，复验通过方可提交交付。受阻的事项如实报告。更新本 Skill 时同步维护统一系统提示词，执行 [发布验收](references/release.md)。

常规列表必须执行[常规列表强制验收](common/patterns/list.md#常规列表强制验收)，发布前运行 node list-contract-check.cjs。
