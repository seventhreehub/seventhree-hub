import test from 'node:test';
import assert from 'node:assert/strict';
import { matchPresentation } from '../src/sportsPresentation.mjs';
import { DARK,LIGHT } from '../src/mobilePalette.mjs';
import { contrastRatio } from '../src/mobileQuality.mjs';

test('paired results retain ordering, zero scores, and provisional status',()=>{
  assert.deepEqual(matchPresentation({paired:true,summary:'0 – 100',live:true}),{
    status:'Live · provisional',scores:['0','100'],summary:'0 – 100',live:true
  });
  assert.deepEqual(matchPresentation({paired:true,summary:'94:83'}).scores,['94','83']);
  assert.equal(matchPresentation({paired:true,summary:'94-83'}).status,'Final result');
});
test('free-format and individual results are never split or invented',()=>{
  for(const summary of ['A 94, B 83','15.5 - 12.5','DQ','5 - 8 - 10','  ']){
    assert.equal(matchPresentation({paired:true,summary}).scores,null);
  }
  assert.equal(matchPresentation({paired:false,summary:'94-83'}).scores,null);
  assert.equal(matchPresentation({past:true}).status,'Result pending');
  assert.equal(matchPresentation({}).status,'Upcoming');
  assert.equal(matchPresentation({past:true,live:true}).status,'Live · provisional');
});
test('new light and dark palette retains readable core text and accents',()=>{
  for(const b of [DARK,LIGHT]){
    for(const surface of [b.bg,b.surface,b.surfaceElevated,b.feature,b.highlight]){
      for(const label of [b.white,b.muted,b.accent]){
        assert.ok(contrastRatio(label,surface)>=4.5,`${b.mode}: ${label} on ${surface}`);
      }
    }
    assert.ok(contrastRatio(b.onPrimary,b.primary)>=4.5);
    assert.ok(contrastRatio(b.green,b.feature)>=4.5);
    assert.ok(contrastRatio(b.controlBorder,b.bg)>=3);
  }
});
