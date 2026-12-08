import XLSX from './vendor/xlsx.full.min.js';

export const shipmentWorkbook={
  columns:[
    {field:'id',title:'运单编号',width:140},
    {field:'status',title:'状态',options:['运输中','已签收'],width:116},
    {field:'carrier',title:'承运商',width:180},
  ],
  example:['YD-1300','运输中','示例承运商'],
  name:'运单导入',
};
export const maxFileSize=5*1024*1024;
export const maxDataRows=10000;

export function checkWorkbookFile(file){
  if(!/\.xlsx?$/i.test(file.name))throw new Error('仅支持 .xls、.xlsx 格式，请重新选择文件');
  if(file.size>maxFileSize)throw new Error('上传失败，文件体积已超过 5 MB，请调整后重新上传！');
}
export function readWorkbook(buffer,filename,workbook=shipmentWorkbook){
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
    range:{s:{r:range.s.r,c:0},e:{r:range.e.r,c:workbook.columns.length-1}}
  });
  const text=value=>String(value??'').trim();
  const headers=rows.shift()?.map(text);
  if(!headers||workbook.columns.some(({title},index)=>headers[index]!==title))throw new Error('请使用 Excel 模板中的列名和顺序');
  const mapped=rows.flatMap((cells,index)=>{
    const values=cells.map(text);
    if(!values.some(Boolean))return [];
    return [{key:range.s.r+index+2,...Object.fromEntries(workbook.columns.map(({field},i)=>[field,values[i]??'']))}];
  });
  if(!mapped.length)throw new Error('文件没有可导入的数据');
  return mapped;
}
export function downloadWorkbookTemplate(workbook=shipmentWorkbook){
  const book=XLSX.utils.book_new();
  const sheet=XLSX.utils.aoa_to_sheet([workbook.columns.map(({title})=>title),workbook.example]);
  sheet['!cols']=workbook.columns.map(({width})=>({wch:Math.max(14,(width||120)/8)}));
  XLSX.utils.book_append_sheet(book,sheet,workbook.name);
  XLSX.writeFile(book,workbook.name+'模板.xlsx');
}
