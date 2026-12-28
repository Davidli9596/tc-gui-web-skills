# 下载中心

[框架下载中心](../framework.md#框架下载中心) 维护任务状态及呈现；[导航规则](navigation-shell.md#下载中心) 维护入口；[接入业务](../../workflows/integrate-business.md) 维护跨模块调用。导出入口由 PRD 与权限决定。

## 所有业务的导出验收

1. 先确认角色、数据范围、列表筛选、勾选规则、导出模板和上限。无授权或 PRD 没有导出时禁止新增入口。按需求取筛选结果，再按勾选主键取交集，空交集不得扩大到全量。复用 [export-policy.mjs](../../assets/tongchi-web-starter/export-policy.mjs)，由业务传入上限。主从明细按 PRD 定义的计数单位展开。
2. 复用 [DownloadCenter](../../assets/tongchi-web-starter/download-center.jsx)。缓存、用户偏好按系统和当前身份隔离，实际接入传递独立账号标识，禁止用角色代替真实用户。默认文件名为菜单名_年月日_时分秒及原扩展名。来源仅列有记录的系统，支持名称模糊检索，按时间倒序。样板默认 30 天清理，业务另有规定时同时调整时效和提示。
3. [公共脚本](../../assets/tongchi-web-starter/export-policy-check.cjs)随打包执行。业务用例还要在浏览器点实际入口，核对全量、筛选、勾选三种适用范围，读取下载文件，逐列核对表头、内容、排序与行数。测试限制值和超一条、确认、取消、刷新、过期及无权限场景。不得以出现下载提示代替文件验证。
