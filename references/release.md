# 发布与更新

`VERSION` 是 Skill 包版本，使用语义化版本。设计规范中单独记录的版本对应各文档。

## 发布维护者

GitHub 仓库根目录对应本 Skill 目录。首次发布前配置 `origin`，并在仓库根目录加入 `release-source.json`，内容为 `{"github":"https://github.com/<所有者>/<项目>.git"}`。也可填 GitHub SSH 地址。仓库地址与包一起发布，凭据由 SSH Agent 或 Git Credential Helper 提供。

1. 完成变更与验收，更新 `VERSION`、共享运行版本及统一系统提示词。发布版本必须高于 GitHub 已发布版本。执行下方统一系统提示词复核及同步检查。
2. 提交变更与版本文件并确认工作区干净。在该提交创建 `v<VERSION>` 标签。发布标签应保持稳定，可在 GitHub 配置受保护的 `v*` 标签。
3. 用原子推送发布当前分支和对应标签。以下命令应在已确认的发布分支运行。

   ```sh
   version=$(cat VERSION)
   git tag -a "v$version" -m "Release $version"
   git push --atomic origin HEAD "refs/tags/v$version"
   ```

4. 运行 `python3 -B scripts/portable_zip.py "v$(cat VERSION)" ../tc-gui-web-skills.zip` 从该标签生成安装附件。禁止直接上传 git archive ZIP。Skill 与业务包共用 portable_zip.py，保留中文原名，使用 Unix 来源和非 ASCII 路径 UTF-8 标志。Windows 使用系统 PowerShell Expand-Archive，并复验已安装的 PowerShell 7；macOS/Linux 使用 unzip。禁止保留设备名、非法字符、尾部空格或点、大小写冲突和文件目录冲突，运行 scripts/check_zip.py 后对实际包用 Python 和系统原生工具双解压核对路径及字节，失败阻断发布，保留顶层 `tc-gui-web-skills/`。用首次安装包验证一次远端检查。后续使用者通过标签获取新版本。

## 统一系统提示词同步验收

同步复核[产品场景提示词](../PRODUCT-PROMPTS.md)。新建、修改、问题修复、整体规范升级均应可独立复制，每份不超过 210 字符，使用统一发布地址，详细执行要求由 Skill 加载，禁止固定版本或跳过预发布版本。

每次发布 Skill（包括只更新公共规则、样板或版本），逐项复核根目录 `SYSTEM-PROMPT.md` 与本次规则变更。该文件是所有产品统一使用入口。入口使用固定发布列表地址，禁止写入版本号、特定标签或设计资料链接。详细约束同步维护在 [完整执行规则](../EXECUTION-RULES.md)。

- 核对新增、修改、改版、迁移的适用范围，需求解析、功能基线、前置复用清单、公共规则、专项规则、实际入口验收与交付条件。规则新增或变更时同步更新提示词对应内容，保持详细条款以当前 Skill 专项为准。
- 人工逐项核对后运行 `python3 scripts/check_system_prompt.py --record-review`，记录当前版本、提示词和规则文件的审阅指纹。随后运行 `python3 scripts/check_system_prompt.py` 和 `python3 scripts/check_structure.py`，必须均输出 `PASS`。包含设计器或业务专项共享实现修改时，从全新初始化的独立实际入口运行相应验收脚本（包含 `--form-designer` 和业务专项），并测其它使用这些公共组件的业务样板。指纹用于检测修改后未重新复核的情况，实际规则语义仍需人工核对。
- 在待发布归档解压的干净目录再次执行检查，确认文件和审阅记录随包交付。任何失败须修复并复核，方可提交、交付或发布。

## 使用者

首次在官方仓库或安装包中运行 `python3 scripts/update.py --install-dir <宿主技能目录>/tc-gui-web-skills`，目标必须不存在。后续每次任务运行已安装的 `scripts/update.py`，核对输出与安装目录 VERSION 并重新加载同版规则。以根目录 [SYSTEM-PROMPT.md](../SYSTEM-PROMPT.md) 作为统一使用入口。每次调用时，Skill 会指示运行检查脚本。脚本需要 Python 3.9 及以上、Git、网络访问和本地安装目录的写权限。私有项目使用具备读取权限的现有 Git 凭据。

独立环境可通过 `TC_GUI_WEB_SKILLS_GITHUB_URL` 设置受信任的 GitHub 源地址，该环境变量优先于包内配置。更新只识别 SemVer 格式的 `v*` 标签，包含预发布标签；如需稳定渠道，使用仅发布稳定标签的仓库。远端版本等于或低于本地时继续使用本地版本。使用者通过 Skill 指令触发更新，执行时仍遵循宿主的网络和写入授权。

如更新过程中断且安装目录缺失，先将同级 `.tc-gui-web-skills.previous` 恢复为 `tc-gui-web-skills`。确认没有更新进程运行后，可清理同级残留的 `.tc-gui-web-skills.update-lock` 空目录再重试。

## 共享组件和 EIAM 样板发布前复验

从候选 ZIP 解压，安装 starter 依赖，运行 `python3 -B scripts/check_shared_release.py`。必须通过结构、提示词、反例、导出范围、商品 CSV、跨业务及不同演示身份下载隔离、会话验收。对 EIAM 样板更新，还必须按[业务交付流程](../workflows/business-delivery.md)提供独立原文，以 eiam-preview.json 重新初始化并运行 package_demo.py --preview。源码、构建与解压入口均需通过浏览器回归。正式业务验收另行核验真实集成。

## 按变更范围复验
维护 Skill 时，文档变更检查结构和提示词，组件变更跑相应共享测试和代表页面，隔离变更增加跨业务反向测试。列表公共回归使用 scripts/acceptance/shared-list-check.cjs，业务反例使用 scripts/acceptance/page-contract-check.cjs。重大架构变更做全量回归。无需为了规则整理新建完整业务 Demo。实际交付业务包仍按[交付流程](../workflows/business-delivery.md)验收。
