# 业务入口与交付强制验收

所有业务的新建、修改、改版、迁移均执行。缺少可核实的原始需求时仅允许标记预览，不可宣称正式完成。

1. 在项目外建立独立需求清单。逐节核对原始 PRD、HTML、链接、附件和现有业务，明确版本、模块、实际角色、数据范围、默认页、首屏页签、各路由菜单、表头、样例、按钮和禁止项。逐项记录来源、角色、权限、入口、结果、测试编号和复用组件。禁止从样板或运行结果反推期望。版本更新忙时重试，未确认当前版本不得用项目记录代替。
2. 在 business-entries.json 和 business-apps.jsx 注册实际业务。一个入口对应一个目标业务，缺少业务时先用共享框架接入，禁止加载其它业务填空。工作台等跨系统入口须由需求明确触发。按 eiam-preview.json 的结构编写外部清单，替换全部样例。pages 按页面设置 route、menus、tabs、sample、headers、actions。非列表声明 type、contentSelector。正式交付 mode 为 delivery，reviewed 为 true，requirements 每项必须有 id、source、role、permission、entry、expected，按顺序对应 cases。runner 为项目内可执行的浏览器用例，逐项断言后返回已通过编号。每个角色均测试正反权限与数据隔离。人工对照原文与测试代码，禁止直接返回清单编号。
3. 新建执行 python3 scripts/init_project.py 目标目录 --app 业务键 --plan 外部清单。现有项目在独立副本中同步验收文件与 business-plan.json，保留原业务。重建运行包。项目根 index.html 与业务入口必须一致，禁止将无关样板作为预览。该业务运行必需的其他页面列在 extra，其他文件列在 assets。
4. 执行 python3 scripts/package_demo.py 项目目录 --plan 外部清单。仅生成预览时追加 --preview。检查 Skill、项目、运行时和声明版本，核验解压后每个列表，独立浏览器分别从源码、构建和解压根入口无参数启动，核对系统、首屏路由、菜单、页签、业务字段、按钮、示例数据及功能用例。比对文件清单与内容。另实测实际分享 URL 和各角色，未执行的项目不能记为通过。
5. 任何错配、未核验原始需求、遗漏、额外操作、错误权限或旧版本均阻止正式交付。单页 verify-project.cjs 通过不代表整包可交付。只发本次验收得到的业务包，禁止把完整 starter、历史 ZIP 或其他产品目录当成业务交付物。

## 多文档输入

一次收到多个链接时逐个登记 sources，按编号建立 coverage。每项保留 section、feature、status 和对应 case。tested 必须实际执行，missing、unverified 阻断正式交付，superseded 须记录覆盖它的来源 by 和变更依据 reason。不同来源关联同一用例时仍需在各自章节登记。先从外部需求逐份核对清单与附件，再执行自动验收。脚本不能判断原文中未登记的需求。运行 python3 scripts/check_business_gate.py 验证反例。禁止将样板清单直接标记为正式需求。
