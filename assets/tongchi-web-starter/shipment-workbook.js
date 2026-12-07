import XLSX from './vendor/xlsx.full.min.js';

export const workbookHeaders=['运单编号','状态','承运商'];
export const maxFileSize=5*1024*1024;
export const maxDataRows=10000;

export function checkWorkbookFile(file){
  if(!/\.xlsx?$/i.test(file.name))throw new Error('仅支持 .xls、.xlsx 格式，请重新选择文件');
  if(file.size>maxFileSize)throw new Error('上传失败，文件体积已超过 5 MB，请调整后重新上传！');
}
export function readWorkbook(buffer,filename){
  const bytes=new Uint8Array(buffer);
  const xlsx=/\.xlsx$/i.test(filename);
  const signature=xlsx?[0x50,0x4b,0x03,0x04]:[0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1];
  const rawBiff=!xlsx&&[0x09,0x02,0x04,0x08].includes(bytes[1])&&bytes[0]===0x09;
  if(!rawBiff&&!signature.every((byte,index)=>byte===bytes[index]))throw new Error('文件内容与 Excel 格式不符，请重新选择');
  let sheet;
  try{
    const book=XLSX.read(bytes,{type:'array',sheets:0,sheetRows:maxDataRows+2,cellFormula:false,cellHTML:false});
    sheet=book.Sheets[book.SheetNames[0]];
  }catch{
    throw new Error('无法读取 Excel 文件，请检查文件是否损坏或加密');
  }
  if(!sheet?.['!ref'])throw new Error('文件没有可导入的数据');
  const range=XLSX.utils.decode_range(sheet['!ref']);
  const fullRange=XLSX.utils.decode_range(sheet['!fullref']||sheet['!ref']);
  if(fullRange.e.r-range.s.r>maxDataRows)throw new Error('数据行不可超出 1 万条，请拆分后重新上传');
  const rows=XLSX.utils.sheet_to_json(sheet,{
    header:1,raw:false,defval:'',blankrows:true,
    range:{s:{r:range.s.r,c:0},e:{r:range.e.r,c:2}}
  });
  const text=value=>String(value??'').trim();
  if(rows.shift()?.map(text).join(',')!==workbookHeaders.join(','))throw new Error('请使用 Excel 模板中的运单编号、状态、承运商三列');
  const mapped=rows.map(([id,status,carrier],index)=>({
    key:range.s.r+index+2,id:text(id),status:text(status),carrier:text(carrier)
  })).filter(({id,status,carrier})=>id||status||carrier);
  if(!mapped.length)throw new Error('文件没有可导入的数据');
  return mapped;
}
export function downloadWorkbookTemplate(){
  const book=XLSX.utils.book_new();
  const sheet=XLSX.utils.aoa_to_sheet([workbookHeaders,['YD-1300','运输中','示例承运商']]);
  sheet['!cols']=[{wch:18},{wch:14},{wch:28}];
  XLSX.utils.book_append_sheet(book,sheet,'运单导入');
  XLSX.writeFile(book,'运单导入模板.xlsx');
}
