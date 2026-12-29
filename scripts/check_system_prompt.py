#!/usr/bin/env python3
"""Check the unified system prompt and its reviewed rule revision."""
import argparse
import re
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROMPT = ROOT / "SYSTEM-PROMPT.md"
REVIEW = ROOT / "system-prompt-review.json"
RELEASES = "https://github.com/Davidli9596/tc-gui-web-skills/releases"
PRIORITY = '优先复用业务组件，其次使用 Ant Design，最后才允许自定义。'
SUMMARY = '任务和消息默认各展示当前分类前 5 条，不足 5 条按实际数量显示。'


def check_entry(prompt, skill):
    if 'mastergo.com' in prompt.lower():
        raise ValueError('统一入口不得依赖 MasterGo 链接')
    for entry in (prompt, skill):
        if PRIORITY not in entry or SUMMARY not in entry or '前 3 条' in entry:
            raise ValueError('缺少组件优先级或工作台五条摘要规则')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


SCENARIOS = {
    "新建": ("新建独立 Demo", "本次需求"),
    "修改": ("修改当前 Demo", "保留", "修改需求"),
    "问题修复": ("当前 Demo", "修复", "保留原有业务功能", "问题描述", "问题截图"),
    "整体规范升级": ("升级当前 Demo", "保留", "升级范围"),
}


def check_short(name, body, terms):
    fields = ['所属系统', *terms[-2:]] if name == '问题修复' else ['所属系统', terms[-1]]
    required = ('同驰 GUI Web Skill 最新版本（含预发布版本）', '全部适用规范',
                '自行验收通过后再交付', '所属系统【系统编码 + 系统名称】', *terms)
    if (len(body.strip()) > 210 or body.splitlines().count(RELEASES) != 1
            or re.search(r'\d+\.\d+\.\d+|/tag/|/releases/latest|mastergo\.com', body, re.I)
            or re.findall(r'^([^【\n]+)【[^】\n]+】$', body, re.M) != fields
            or not all(t in body for t in required)):
        raise ValueError(name + '提示词超长、字段异常或缺少最新版及验收要求')


def check_scenarios(text):
    blocks = re.findall(r"^## (.+?)\n\n```text\n([\s\S]*?)\n```$", text, re.M)
    if [name for name, _ in blocks] != list(SCENARIOS):
        raise ValueError("四种场景必须各有一个可复制的提示词")
    for name, body in blocks:
        check_short(name, body, SCENARIOS[name])


def review_snapshot():
    scenarios = ROOT / "PRODUCT-PROMPTS.md"
    check_scenarios(scenarios.read_text(encoding="utf-8"))
    for path in ("README.md", "SKILL.md"):
        if "(PRODUCT-PROMPTS.md)" not in (ROOT / path).read_text(encoding="utf-8"):
            raise ValueError(path + " 缺少产品场景入口")

    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    entry = PROMPT.read_text(encoding="utf-8")
    check_short('通用', entry, ('新建、修改、改版或迁移', '本次需求'))
    prompt = (ROOT/"EXECUTION-RULES.md").read_text(encoding="utf-8")
    check_entry(prompt, (ROOT / "SKILL.md").read_text(encoding="utf-8"))
    required = ("自动安装或更新", "未经授权不得修改现有产品页面", "浏览器逐页实测", "验收脚本",
                "实际版本", "未验证项", "交付入口", "所属系统（编码和名称）", "暂停并询问", "原始 PRD 独立复核", "业务数据隔离",
                "关联数据动态联动", "跨业务反向验收", "同类问题", "复测", "回归关联流程",
                "规范差异", "逐页回归", "模拟结果不得代替真实集成验收", RELEASES, "common/patterns/list.md","page-contract.cjs","baseline","rowActions", "workflows/business-delivery.md", "scripts/package_demo.py", "--plan", "ZIP 解压入口", "scripts/update.py", "预发布版本", "需求解析强制前置条件",
                "页面与组件复用强制前置条件", "交付前强制验收条件",
                "最终交付条件")
    rules = (ROOT/"common/patterns/list.md").read_text()
    for key in ("350px","5 列","空值显示 -","间距 12px"):
        if key not in rules: raise ValueError("公共列表缺失 "+key)
    missing = [item for item in required if item not in prompt]
    if missing:
        raise ValueError("统一系统提示词缺少必需内容: " + ", ".join(missing))
    if "(SYSTEM-PROMPT.md)" not in (ROOT / "SKILL.md").read_text(encoding="utf-8"):
        raise ValueError("SKILL.md 缺少统一使用入口")

    paths = [ROOT / "SKILL.md", PROMPT, scenarios, ROOT / "EXECUTION-RULES.md", ROOT / "README.md", ROOT / "scripts/update.py"]
    for directory in ("common", "references", "business-lines", "workflows", "demos"):
        paths.extend(sorted((ROOT / directory).rglob("*.md")))
    return {"version": version, "reviewed_files": {
        str(path.relative_to(ROOT)): digest(path) for path in sorted(paths)
    }}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record-review", action="store_true",
                        help="Record the revision after reviewing the prompt against the rules")
    args = parser.parse_args()
    snapshot = review_snapshot()
    if args.record_review:
        REVIEW.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n",
                          encoding="utf-8")
    if json.loads(REVIEW.read_text(encoding="utf-8")) != snapshot:
        raise ValueError("提示词、规范或版本已变更；复核并同步后执行 --record-review")
    print(f"PASS SYSTEM-PROMPT {snapshot['version']}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        raise SystemExit(f"FAIL SYSTEM-PROMPT: {error}") from error
