# 发布与更新

`VERSION` 是 Skill 包版本，使用语义化版本。设计规范中单独记录的版本对应各文档。

## 发布维护者

GitHub 仓库根目录对应本 Skill 目录。首次发布前配置 `origin`，并在仓库根目录加入 `release-source.json`，内容为 `{"github":"https://github.com/<所有者>/<项目>.git"}`。也可填 GitHub SSH 地址。仓库地址与包一起发布，凭据由 SSH Agent 或 Git Credential Helper 提供。

1. 完成变更与验收，更新 `VERSION`。发布版本必须高于 GitHub 已发布版本。
2. 提交变更与版本文件并确认工作区干净。在该提交创建 `v<VERSION>` 标签。发布标签应保持稳定，可在 GitHub 配置受保护的 `v*` 标签。
3. 用原子推送发布当前分支和对应标签。以下命令应在已确认的发布分支运行。

   ```sh
   version=$(cat VERSION)
   git tag -a "v$version" -m "Release $version"
   git push --atomic origin HEAD "refs/tags/v$version"
   ```

4. 从该标签打包分发初始安装 ZIP，保留顶层 `tc-gui-web-skills/`。用首次安装包验证一次远端检查。后续使用者通过标签获取新版本。

## 使用者

将发布包安装到应用使用的 Skill 目录。每次调用时，Skill 会指示运行检查脚本。脚本需要 Python 3.9 及以上、Git、网络访问和本地安装目录的写权限。私有项目使用具备读取权限的现有 Git 凭据。

独立环境可通过 `TC_GUI_WEB_SKILLS_GITHUB_URL` 设置受信任的 GitHub 源地址，该环境变量优先于包内配置。更新只识别 SemVer 格式的 `v*` 标签，包含预发布标签；如需稳定渠道，使用仅发布稳定标签的仓库。远端版本等于或低于本地时继续使用本地版本。使用者通过 Skill 指令触发更新，执行时仍遵循宿主的网络和写入授权。

如更新过程中断且安装目录缺失，先将同级 `.tc-gui-web-skills.previous` 恢复为 `tc-gui-web-skills`。确认没有更新进程运行后，可清理同级残留的 `.tc-gui-web-skills.update-lock` 空目录再重试。
