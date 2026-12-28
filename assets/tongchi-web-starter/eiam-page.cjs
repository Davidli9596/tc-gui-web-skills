const assert=require('node:assert/strict');
module.exports=async(v,rows,eq)=>{
  await v.getByPlaceholder('请输入系统名称').waitFor();
  await v.getByPlaceholder('请输入菜单编码或名称').waitFor();
  assert(await v.locator('.ant-table-row-level-1').count());
  for(const [kind,actions] of [['目录',['编辑','删除']],['菜单',['关联权限','编辑','删除']],['权限集',['关联权限']]]){
   const row=rows.find(r=>r.some(c=>c.value===kind));assert(row,kind);eq(row.find(c=>c.action).links,actions);
  }
};
