#!/usr/bin/env python3
"""Check the unified system prompt and its reviewed rule revision."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROMPT = ROOT / "SYSTEM-PROMPT.md"
REVIEW = ROOT / "system-prompt-review.json"
RELEASES = "https://github.com/Davidli9596/tc-gui-web-skills/releases"
REQUIRED_LINKS = (
    RELEASES,
    "https://mastergo.com/goto/YBX3bQVm?page_id=M&file=154565845141502",
    "https://mastergo.com/goto/YBX8n26x?page_id=1020:050222&file=152702635293674",
)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def review_snapshot():
    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    prompt = PROMPT.read_text(encoding="utf-8")
    required = (*REQUIRED_LINKS, "350px","5 列","空值显示 -","间距 12px","page-contract.cjs","baseline","rowActions", "workflows/business-delivery.md", "scripts/package_demo.py", "--plan", "ZIP 解压入口", f"{RELEASES}/tag/v{version}",
                f"当前版本：v{version}", "需求解析强制前置条件",
                "页面与组件复用强制前置条件", "交付前强制验收条件",
                "最终交付条件")
    missing = [item for item in required if item not in prompt]
    if missing:
        raise ValueError("统一系统提示词缺少必需内容: " + ", ".join(missing))
    if "(SYSTEM-PROMPT.md)" not in (ROOT / "SKILL.md").read_text(encoding="utf-8"):
        raise ValueError("SKILL.md 缺少统一使用入口")

    paths = [ROOT / "SKILL.md", PROMPT]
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
