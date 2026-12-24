#!/usr/bin/env python3
"""Validate links, demo entrypoints and the reorganized skill's version contract."""
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
STARTER = ROOT / 'assets/tongchi-web-starter'


def anchor(heading):
    return re.sub(r'[^\w\- ]', '', heading.lower()).replace(' ', '-')


def main():
    version = (ROOT / 'VERSION').read_text().strip()
    assert json.loads((STARTER / 'starter-version.json').read_text())['version'] == version
    assert json.loads((STARTER / 'package.json').read_text())['version'] == version
    links = 0
    documents = [p for p in ROOT.rglob('*.md') if '_source' not in p.relative_to(ROOT).parts]
    for path in documents:
        for target in re.findall(r'\]\(([^\s)]+)\)', path.read_text()):
            url = urlsplit(target)
            if url.scheme:
                continue
            destination = (path.parent / unquote(url.path)).resolve() if url.path else path
            assert destination.exists(), f'{path.relative_to(ROOT)}: missing {target}'
            if url.fragment and destination.suffix == '.md':
                headings = re.findall(r'^#+\s+(.+)$', destination.read_text(), re.M)
                assert unquote(url.fragment) in map(anchor, headings), f'{path.relative_to(ROOT)}: missing anchor {target}'
            links += 1
    for directory in ('common', 'business-lines', 'demos'):
        assert (ROOT / directory / 'index.md').is_file()
    for path in STARTER.glob('*.cjs'):
        assert (ROOT / 'scripts/acceptance' / path.name).is_file(), path.name
    for path in ('skill-check.html', 'approval.html', 'lbbc-demo.html', 'workbench.html', 'crm-demo.html', 'index.html', 'eiam.html', 'tms-shipments.html', 'business-entries.json', 'eiam-preview.json'):
        assert (STARTER / path).is_file(), path
    print(f'PASS STRUCTURE {version}: {len(documents)} documents, {links} local references')


if __name__ == '__main__':
    main()
