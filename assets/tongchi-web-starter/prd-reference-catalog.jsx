import {systems} from './approval-template-demo';

// Demo catalogs reflect PRD identifiers only where known. Other codes are labeled local samples.
const systemCodes={'EOS 同驰云枢':'00','PIM 商品中台':'03','WMS 仓储管理':'06'};
const eosMenuCodes={'工作流':'000001','任务列表':'000012','流程模板':'000022'};
export const approvalReferenceCatalog=Object.entries({...systems,'EOS 同驰云枢':['工作流','任务列表',...systems['EOS 同驰云枢']]}).map(([name,menus])=>({
 name,code:systemCodes[name],menus:menus.map((menu,index)=>({name:menu,code:name==='EOS 同驰云枢'?eosMenuCodes[menu]:`样例 ${systemCodes[name]}${String(index+1).padStart(4,'0')}`})),
}));
export const approvalReferenceValid=(system,menu)=>Boolean(approvalReferenceCatalog.find(item=>item.name===system)?.menus.some(item=>item.name===menu));
