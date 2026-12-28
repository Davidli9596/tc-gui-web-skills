export const demoRoles = ['演示管理员', '子系统产品', '发版负责人', '只读人员'];

export function canManage(role, route) {
  return role === '演示管理员' || (role === '子系统产品' && route === 'init');
}

export function canTransition(role, action, state) {
  if (action === '发布' || action === '撤销发布') {
    const expected = action === '发布' ? '待发布' : '已发布';
    return state === expected && ['演示管理员', '发版负责人'].includes(role);
  }
  return action === '退回草稿' && state === '待发布' && canManage(role, 'init');
}

export function releaseLog(record, action, actor, time) {
  const payload = {action, actor, time, code:record.code, system:record.system};
  const releasing = action === '发布' || action === '撤销发布';
  const entries = [{...payload, area:'初始化配置', target:record.name,change:[record.code,record.name,record.version,record.system].join(' · ')}];
  if (!releasing) return entries;
  for(const menu of record.menus||[])entries.push({...payload,action:action==='发布'?'新增':'删除',area:'菜单管理',target:menu.label,change:record.system+' '+menu.kind+' '+menu.label});
  const grants = new Map();
  for (const point of record.points || []) {
    for (const role of point.roles || []) {
      if (!grants.has(role)) grants.set(role,new Set());
      for (const menu of point.menus || []) grants.get(role).add(menu+'('+point.code+')');
    }
  }
  for (const [role, permissions] of grants) {
    entries.push({...payload, area:'角色权限', target:role,
      change:(action==='发布'?'新增权限：':'移除权限：')+record.system+':'+[...permissions].join('、')});
  }
  return entries;
}
