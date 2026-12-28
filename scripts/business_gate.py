"""Validate an independently reviewed multi-source business plan, before build and packaging."""
import json
from source_review import verify_text, review
from pathlib import Path

REGISTRY = Path(__file__).resolve().parents[1]/'assets/tongchi-web-starter/business-entries.json'

def validate(plan, originals):
    def require(value,msg):
        if not value:raise ValueError(msg)
    sources=plan.get('sources',{})
    require(isinstance(sources,dict) and sources and all(str(k).strip() and isinstance(v,str) and v.strip() for k,v in sources.items()),'未列明需求来源')
    for field in ('owner','request'):
        value=plan.get(field)
        require(isinstance(value,str) and value.strip() and '【' not in value and value.strip() not in ('未填','待确认','-'),field+' 缺失，请询问产品')
    app=json.loads(REGISTRY.read_text(encoding='utf-8')).get(plan.get('app'))
    require(app and app.get('name') and plan['owner'].strip()==app['name']==plan.get('name') and app['system']==plan.get('system'),'所属系统与注册入口冲突，请询问产品')
    verify_text(plan['request'],app)
    hashes=review(plan,originals,app)
    require(plan.get('sourceSystems')=={key:app['system'] for key in sources},'需求归属缺失或冲突，请询问产品')
    if plan.get('newProject') is not True or 'projectSystem' in plan:
        require(plan.get('projectSystem')==app['system'],'项目归属缺失或冲突，请询问产品')
    linked=plan.get('relatedSystems',[])
    tests=plan.get('isolationCases',{})
    require(isinstance(linked,list) and all(isinstance(k,str) and k.strip() and k.lower()!=plan['system'].lower() for k in linked),'关联系统须与主系统区分')
    require(isinstance(tests,dict) and set(tests)==set(linked) and all(case in plan['cases'] for case in tests.values()),'每个关联系统必须有动态联动与跨业务反向验收用例')
    integrations=plan.get('integrationStatus',{})
    if plan.get('app')=='eiam' and plan.get('runner')=='eiam-regression.cjs':
        require(plan.get('mode')=='preview','EIAM 本地回归仅限预览')
        require(all(integrations.get(k)=='未验证' for k in ('真实认证','TCMIS 同步','实服权限')),'模拟验收不可替代真实集成')
        require(all('eiam-'+n+'.cjs' in plan['cases'] for n in ('operations','extended','extra','reverse','boundary')),'EIAM 样板缺少强制复验')
    if plan.get('mode')=='delivery':
        require(all(v=='已验证' for v in integrations.values()),'存在未验证集成')
    inventory=plan.get('coverage',{})
    require(sources.keys()==inventory.keys(),'来源与覆盖清单不一致')
    require(plan.get('pages') and plan.get('roles') and plan.get('reuse'),'缺少页面、角色或复用清单')
    routes=[p['route'] for p in plan['pages']]
    require(len(set(routes))==len(routes) and plan['route'] in [plan['system']+':'+r for r in routes],'默认路由与页面清单不一致')
    for k,items in inventory.items():
        require(items and all(row.get('feature') and row.get('section') and row.get('status') in ('tested','missing','unverified','superseded') for row in items),'需求未拆解 '+k)
        for row in items:
            if row['status']=='superseded':
                require(row.get('by') in sources and row['by']!=k and row.get('reason'),'缺少版本变更依据')
            elif row['status']=='tested':
                require(row.get('case') in plan['cases'],'缺少功能用例 '+k)
            else:require(plan['mode']=='preview','存在缺失或未验证功能 '+k+' '+row['feature'])
    if plan['mode']=='delivery':
        requirements=plan.get('requirements',[])
        require(plan.get('reviewed') is True and [r['id'] for r in requirements]==plan['cases'],'未核对完整需求')
        require(set(plan['roles'])=={r['role'] for r in requirements},'角色未覆盖')
        require(all(any(row.get('case')==r['id'] for row in inventory[r['source']]) for r in requirements),'用例来源不匹配')
        require(all(r.get(k) for r in requirements for k in ['permission','entry','expected']),'缺少权限或预期结果')
    for page in plan['pages']:
        require(page.get('basis') in sources and str(page.get('baseline','')).strip(),'缺少页面来源或复用依据')
        for field in ('queries','headers','actions','rowActions'):
            require(isinstance(page.get(field),list) and all(isinstance(x,str) and x.strip() for x in page[field]),'缺少字段或操作清单 '+field)
        if plan['system']=='eiam' and page['route']=='users':
            require('账号' not in page['headers'],'用户列表禁止增加账号列')
        if plan['system']=='eiam' and page['route']=='menus':
            require(page.get('layout')=='system-tree','菜单管理须复用系统及菜单树')

    return hashes
