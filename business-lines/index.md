# 业务域配置与交付

通过一个 Skill 分发通用框架、主题、查询表单、列表、详情、编辑、导入导出和消息反馈。PIM、TMS、CRM、WMS、EOS 的术语、菜单、字段以及业务操作随各自业务配置维护。仅配置这次需求实际交付的模块。

## 在共享框架挂载业务页

1. 新项目执行 `python3 <Skill目录>/scripts/init_project.py <新项目目录>`。以 CRM 客户管理试点开始时加 `--app crm`。Windows 可用 `py -3` 调用同一个脚本。
2. 参照样板 `business-apps.jsx` 声明业务系统标识、名称、菜单组、默认路由和页面组件。HTML 在 `#frameworkDemo` 上设置相应的 `data-app`。每个菜单叶节点都有真实页面组件。业务页通过框架传来的 `onExport(rows, spec)` 进入下载中心。
3. 常规查询直接使用 `query-form.jsx`。字段配置提供 `key`、`label`、可选的 `options` 或自定义 `render`。提交、重置和列表数据由业务页处理。
4. 安装项目声明的依赖并运行 `npm run build`。Windows PowerShell 拦截 `npm.ps1` 时，在环境允许的情况下使用 `npm.cmd install` 和 `npm.cmd run build`，沿用现有安全策略。可用本地静态服务器预览构建后的 HTML。
5. 运行实际交付入口的验收。例如 `npm run verify:project -- crm-demo.html ant-table ant-btn ant-select --standard-list --detail-style --edit --system=crm --route=crm:customer-list --menus=客户管理,客户列表`。菜单验收按侧栏初始可见顺序。查询、详情、编辑以业务需求为准，另实测新增、删除及导入导出。框架 Logo 由构建包内嵌，验收检查图片实际解码。发布到可共享环境时使用目标入口做同样验证。
6. 交付时提供实际 Skill 版本、构建与验收结果，以及可访问预览或包含构建产物的项目 ZIP。本机回环地址供当前机器预览。

## 已有样板

- CRM 客户管理试点在 `crm-demo.html`，可独立启动，配有模拟客户数据、查询、详情、增删改、Excel 导入和框架导出。
- PIM 的成品库、供价与调价样板，以及 TMS 的运单、线路和巡检样板，继续在对应已有入口验收。EOS 可参考工作台、任务和消息入口。WMS 专项随有依据的业务需求加入。


## 业务线目录

- [EOS 同驰云枢](eos/index.md)
- [PIM 商品中台](pim/index.md)
- [TMS 运输管理](tms/index.md)
- [LBBBP 萝卜白菜订单界](lbbbp/index.md)
- [EIAM 身份权限](eiam/index.md)
- [CRM 客户管理](crm/index.md)
- [SRM 供应商管理](srm/index.md)
- [PMS 设备管理](pms/index.md)
- [OMP 统一订单](omp/index.md)
- [WMS 仓储管理](wms/index.md)
- [CSW 客服工作台](csw/index.md)
- [FMS 财务中台](fms/index.md)
