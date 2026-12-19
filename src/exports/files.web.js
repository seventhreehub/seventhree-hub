export async function shareCsv(csv) {
  const uri=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=uri;
  link.download='seventhree-results.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(uri),1000);
}

export async function printHtml(html) {
  const windowTarget=window.open('','_blank','popup');
  if (!windowTarget) throw new Error('Allow a print window and try again.');
  windowTarget.opener=null;
  windowTarget.document.write(html);
  windowTarget.document.close();
  windowTarget.print();
}

export async function shareGraphic() {
  throw new Error('Use the mobile app to save or share the PNG.');
}
