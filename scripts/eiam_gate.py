def validate_eiam(plan, require):
    integrations=plan.get("integrationStatus",{})
    if plan.get('app')=='eiam' and plan.get('runner')=='eiam-regression.cjs':
        require(plan.get('mode')=='preview','EIAM 本地回归仅限预览')
        require(all(integrations.get(k)=='未验证' for k in ('真实认证','TCMIS 同步','实服权限')),'模拟验收不可替代真实集成')
        require(all('eiam-'+n+'.cjs' in plan['cases'] for n in ('operations','extended','extra','reverse','boundary')),'EIAM 样板缺少强制复验')
    for page in plan["pages"]:
        if page['route']=='users':
            require('账号' not in page['headers'],'用户列表禁止增加账号列')
        if page['route']=='menus':
            require(page.get('layout')=='system-tree','菜单管理须复用系统及菜单树')
