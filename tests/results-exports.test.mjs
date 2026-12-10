import assert from 'node:assert/strict';
import {test} from 'node:test';
import {legacyResultRows, printable, shareText, spreadsheetValue, toCsv, weekendSchedule} from '../src/exports/report.mjs';

test('CSV exports protect spreadsheet text yet preserve negative numeric points',()=>{
  assert.equal(spreadsheetValue(' =IMPORTXML("https://example.org")'), '"\' =IMPORTXML(""https://example.org"")"');
  assert.equal(spreadsheetValue(-0.125), '"-0.125"');
  assert.equal(toCsv(['Club','Points'],[['Łódź, A',5.125]]), '"Club","Points"\r\n"Łódź, A","5.125"\r\n');
});
test('printable reports render untrusted fields only as text',()=>{
  const report={title:'<script>x</script>',subtitle:'Track & venue',columns:['Club'],rows:[['Club "A"']]};
  const output=printable(report);
  assert.match(output,/&lt;script&gt;x/);
  assert.doesNotMatch(output,/<script>/);
  assert.match(output,/Track &amp; venue/);
});
test('legacy individual export keeps points while omitting the riders’ names',()=>{
  const rows=legacyResultRows({score_mode:'individual',individual_scores:[{rider:'Private junior',points:4.25}]},[],[]);
  assert.deepEqual(rows,[['Rider 1',4.25]]);
  assert.doesNotMatch(shareText({title:'Final',rows}),/Private junior/);
});
test('team exports include only scores matching the official participating club names',()=>{
  const fixture={result_summary:'Findon 73 – Le Fevre 82 (contact: writer@example.org)'};
  assert.deepEqual(legacyResultRows(fixture,[{name:'Findon'},{name:'Le Fevre'}],['Findon','Le Fevre']),[['Findon',73],['Le Fevre',82]]);
  assert.deepEqual(legacyResultRows(fixture,[{name:'Findon'}],['Findon','Unrelated']),[]);
});
test('weekend previews accept verified track dates and exclude past or unresolved fixtures',()=>{
  const now=new Date(2027,0,4,12);
  const fixtures=[
    {id:'au',event_timestamp:'2027-01-08T16:00:00Z',event_timezone:'Australia/Adelaide',trackDay:'2027-01-09'},
    {id:'legacy',event_timestamp:'2027-01-09T10:00:00Z',event_timezone:'Europe/London',trackDay:'2027-01-09',timezone_review_reason:'unknown'},
    {id:'midweek',event_timestamp:'2027-01-06T10:00:00Z',event_timezone:'Europe/London',trackDay:'2027-01-06'},
  ];
  assert.deepEqual(weekendSchedule(fixtures,f=>f.trackDay,now).map(f=>f.id),['au']);
});
