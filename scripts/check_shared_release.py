"""Run shared release gates in an unpacked Skill with its starter dependencies installed."""
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
starter = root / 'assets/tongchi-web-starter'
for check in ('check_zip', 'check_structure', 'check_system_prompt', 'check_business_gate'):
    subprocess.run([sys.executable, '-B', root / 'scripts' / (check + '.py')], cwd=root, check=True)
for check in ('visible-negative', 'surface-negative', 'workbench-layout-check', 'shared-list-check', 'page-contract-check', 'export-policy-check', 'download-isolation-check', 'lbbc-shared-layout-check', 'eiam-lifecycle-check'):
    subprocess.run(['node', check + '.cjs'], cwd=starter, check=True)
print('PASS shared release checks')
