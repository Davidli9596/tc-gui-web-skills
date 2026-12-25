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


def review_snapshot():
    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    entry = PROMPT.read_text(encoding="utf-8")
    if len(entry)>600 or re.search(r"\d+\.\d+\.\d+|/tag/|/releases/latest|mastergo\.com",entry,re.I):
        raise ValueError("统一入口必须精简且不得锁定版本或仅使用稳定版")
    for term in (RELEASES,"新建、修改、改版或迁移","每次","安装或更新","包含预发布版本","scripts/update.py","VERSION","SKILL.md","EXECUTION-RULES.md","原始需求","复用","现有产品页面","验收脚本","浏览器逐页实测","未验证项","交付入口","本次需求"):
        if term not in entry:
            raise ValueError("精简入口缺少 "+term)
    prompt = (ROOT/"EXECUTION-RULES.md").read_text(encoding="utf-8")
    check_entry(prompt, (ROOT / "SKILL.md").read_text(encoding="utf-8"))
    required = (RELEASES, "350px","5 列","空值显示 -","间距 12px","page-contract.cjs","baseline","rowActions", "workflows/business-delivery.md", "scripts/package_demo.py", "--plan", "ZIP 解压入口", "scripts/update.py", "预发布版本", "需求解析强制前置条件",
                "页面与组件复用强制前置条件", "交付前强制验收条件",
                "最终交付条件")
    missing = [item for item in required if item not in prompt]
    if missing:
        raise ValueError("统一系统提示词缺少必需内容: " + ", ".join(missing))
    if "(SYSTEM-PROMPT.md)" not in (ROOT / "SKILL.md").read_text(encoding="utf-8"):
        raise ValueError("SKILL.md 缺少统一使用入口")

    paths = [ROOT / "SKILL.md", PROMPT, ROOT / "EXECUTION-RULES.md", ROOT / "README.md", ROOT / "scripts/update.py"]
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
