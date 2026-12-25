import json,copy
from pathlib import Path
from business_gate import validate
plan=json.loads((Path(__file__).resolve().parents[1]/'assets/tongchi-web-starter/eiam-preview.json').read_text())
validate(plan)
for name,mutate in [
 ('无页面依据',lambda x:x['pages'][0].pop('baseline')),
 ('多余账号',lambda x:x['pages'][0]['headers'].append('账号')),
 ('遗漏操作清单',lambda x:x['pages'][0].pop('rowActions')),
 ('菜单平铺',lambda x:next(p for p in x['pages'] if p['route']=='menus').pop('layout')),
 ('遗漏需求',lambda x:x['coverage'].pop('6399')),
 ('缺少来源',lambda x:x['sources'].pop('5893')),
 ('错误默认页',lambda x:x.update(route='tms:shipments')),
 ('未验收冒充正式交付',lambda x:x.update(mode='delivery',reviewed=True)),
 ('缺失用例',lambda x:x['cases'].pop(0))]:
    test=copy.deepcopy(plan);mutate(test)
    try:validate(test)
    except ValueError as e:print('BLOCKED',name,str(e))
    else:raise SystemExit('误通过 '+name)
