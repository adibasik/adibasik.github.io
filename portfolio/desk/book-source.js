import {zipSync,strToU8} from 'fflate';

// Static Open XML workbook. All strings are inline text, never user formulas.
window.downloadBook=rows=>{
 const ns='http://schemas.openxmlformats.org/',sheet=ns+'spreadsheetml/2006/main',r=ns+'officeDocument/2006/relationships';
 const files={};
 function add(path,body){files[path]=strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+body)}
 const rels=list=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+list.map(([kind,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+r+'/'+kind+'" Target="'+path+'"/>').join('')+'</Relationships>';
 add('_rels/.rels',rels([['officeDocument','xl/workbook.xml']]));
 add('xl/_rels/workbook.xml.rels',rels([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']]));
 add('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+['workbook','worksheets/sheet1','styles'].map((path,i)=>'<Override PartName="/xl/'+path+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+['sheet.main','worksheet','styles'][i]+'+xml"/>').join('')+'</Types>');
 add('xl/workbook.xml','<workbook xmlns="'+sheet+'" xmlns:r="'+r+'"><sheets><sheet name="Заказы" sheetId="1" r:id="rId1"/></sheets></workbook>');
 add('xl/styles.xml',`<styleSheet xmlns="${sheet}">
 <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
 <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF156444"/><bgColor indexed="64"/></patternFill></fill></fills>
 <borders count="1"><border/></borders>
 <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
 <cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs>
 <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
 const cols=[11,18,14,14,19,14,12,16].map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('');
 const xml=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
  const addr=String.fromCharCode(65+j)+(i+1);
  if(typeof v==='number')return '<c r="'+addr+'"><v>'+v+'</v></c>';
  return '<c r="'+addr+'" s="'+(i?0:1)+'" t="inlineStr"><is><t>'+String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</t></is></c>'
 }).join('')+'</row>').join('');
 add('xl/worksheets/sheet1.xml',`<worksheet xmlns="${sheet}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${xml}</sheetData><autoFilter ref="A1:H${rows.length}"/></worksheet>`);
 const file=new Blob([zipSync(files,{level:4})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='order-desk.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
