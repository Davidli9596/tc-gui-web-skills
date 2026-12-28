import json,copy
from pathlib import Path
from business_gate import validate
plan=json.loads((Path(__file__).resolve().parents[1]/'assets/tongchi-web-starter/eiam-preview.json').read_text())
import tempfile
tmp=tempfile.TemporaryDirectory()
source=Path(tmp.name)/'original.json'
raw={k:{'url':url,'text':k+'_EIAM身份权限_测试文档\n系统管理'} for k,url in plan['sources'].items()}
source.write_text(json.dumps(raw))
validate(plan,source)
validate(dict(plan,newProject=False,projectSystem='eiam'),source)
for name,mutate in [
 ('缺少边界实测',lambda x:x['cases'].remove('eiam-boundary.cjs')),
 ('伪造认证',lambda x:x['integrationStatus'].update({'真实认证':'已验证'})),
 ('遗漏同步',lambda x:x['integrationStatus'].pop('TCMIS 同步')),
 ('实服权限误报',lambda x:x['integrationStatus'].update({'实服权限':'已验证'})),
 ('缺少跨系统测试',lambda x:x['isolationCases'].pop('TMS')),
 ('正文冲突但清单一致',lambda x:x.update(request='PRD 所属系统为 TMS 运输管理，默认打开运单列表')),
 ('所属系统缺失',lambda x:x.pop('owner')),
 ('空白需求',lambda x:x.update(request='  ')),
 ('占位符',lambda x:x.update(owner='【系统编码 + 系统名称】')),
 ('关联业务覆盖入口',lambda x:x.update(app='tms',system='tms',name='TMS 运输管理')),
 ('需求冲突',lambda x:x['sourceSystems'].update({'5893':'tms'})),
 ('项目冲突',lambda x:x.update(newProject=False,projectSystem='tms')),
 ('原项目未核对',lambda x:x.update(newProject=False)),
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
    try:validate(test,source)
    except ValueError as e:print('BLOCKED',name,str(e))
    else:raise SystemExit('误通过 '+name)

for label,body in [('冲突标题','5893_TMS运输管理'),('冲突正文','5893_EIAM身份权限\n本需求所属系统为 TMS'),('末尾归属冲突','5893_EIAM身份权限'+'\n段落'*15+'\n所属系统：TMS'),('归属不明','运单详情')]:
    source.write_text(json.dumps({**raw,'5893':dict(raw['5893'],text=body)}))
    try:validate(plan,source)
    except ValueError as e:print('BLOCKED',label,e)
    else:raise SystemExit('误通过 '+label)
