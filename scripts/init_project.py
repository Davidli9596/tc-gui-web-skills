#!/usr/bin/env python3
"""Initialize a new project with the installed Tongchi React + Ant Design starter."""
import argparse
import shutil
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("destination", type=Path, help="New project directory")
parser.add_argument("--app", choices=("crm",), help="Start from a configured business domain")
args = parser.parse_args()
source = Path(__file__).resolve().parents[1] / "assets" / "tongchi-web-starter"
if not all((source / file).is_file() for file in ("framework-demo.jsx", "package.json", "skill-check.html", "ant-components.js")):
    parser.error("The installed Skill is missing the runnable starter. Install the complete repository.")
if args.destination.exists():
    parser.error("The destination already exists. Integrate with its existing application entry instead.")
shutil.copytree(source, args.destination, ignore=shutil.ignore_patterns("node_modules", ".DS_Store"))
entry = "crm-demo.html" if args.app == "crm" else "skill-check.html"
print(f"PROJECT_ENTRY {args.destination.resolve() / entry}")
