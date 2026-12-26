#!/usr/bin/env python3
"""Select one registered application. Never default to an unrelated example."""
import argparse, json, shutil
from pathlib import Path
root=Path(__file__).resolve().parents[1]
source=root/'assets/tongchi-web-starter'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('destination',type=Path)
parser.add_argument('--app',required=True,help='Registered application key in business-entries.json')
parser.add_argument('--plan',type=Path,required=True,help='Reviewed business requirements and acceptance plan')
parser.add_argument('--originals',type=Path,required=True,help='Separate UTF-8 JSON keyed by source id with url and original text')
args=parser.parse_args()
apps=json.loads((source/'business-entries.json').read_text())
if args.app not in apps:parser.error('未注册业务，先接入 business-apps.jsx 和 business-entries.json，禁止回退')
app=apps[args.app]
plan=json.loads(args.plan.read_text())
from business_gate import validate
digests=validate(plan,args.originals)
if args.destination.exists():parser.error('目标目录已存在')
version=(root/'VERSION').read_text().strip()
if plan.get('version')!=version or plan.get('app')!=args.app or plan.get('system')!=app['system']:
    parser.error('业务或版本不一致')
for key in ('name','route','menus','tabs','source','cases','reuse','mode','roles','pages'):
    if not plan.get(key):parser.error('缺少业务前置项 '+key)
if plan['mode'] not in ('preview','delivery'):parser.error('必须明确交付类型')
if not (source/app['entry']).is_file():parser.error('缺少业务入口')
shutil.copytree(source,args.destination,ignore=shutil.ignore_patterns('node_modules','.DS_Store'))
shutil.copyfile(source/app['entry'],args.destination/'index.html')
shutil.copyfile(args.plan,args.destination/'business-plan.json')
(args.destination/'.source-review.json').write_text(json.dumps(digests,sort_keys=True),encoding='utf-8')
print('PROJECT_ENTRY',args.destination.resolve()/'index.html')
