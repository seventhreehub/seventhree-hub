import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

export async function shareCsv(csv) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is unavailable on this device.');
  const file = new File(Paths.cache,'seventhree-results-'+Date.now()+'.csv');
  file.create();
  file.write('\uFEFF'+csv);
  await Sharing.shareAsync(file.uri,{mimeType:'text/csv',UTI:'public.comma-separated-values-text'});
}

export function printHtml(html) {
  return Print.printAsync({html});
}

export async function shareGraphic(preview) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Image sharing is unavailable on this device.');
  const uri=await captureRef(preview,{format:'png',result:'tmpfile',width:1080,height:1350});
  await Sharing.shareAsync(uri,{mimeType:'image/png',UTI:'public.png'});
}
