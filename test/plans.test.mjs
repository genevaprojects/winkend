import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogue,days,calendar,stamp,cityName} from '../public/plans.js';
test('UTC+8 local day and buffer work across New Year',()=>{
 const at=s=>Date.parse(s+'+08:00');
 const cutoff=days(at('2026-12-31T15:30:00'));
 assert.equal(cutoff[0].date,'2027-01-01');
 assert.deepEqual(days(at('2026-12-31T10:00:00'))[0].available,['14:00','16:30']);
 assert.equal(stamp('2027-01-02','11:00').toISOString(),'2027-01-02T03:00:00.000Z');
});
test('every plan has an explicit city and an export with no secrets',()=>{
 for(const activity of Object.keys(catalogue)){
  assert.match(activity,/^(kl|sg)[012]$/);
  const ics=calendar({id:'id',activity,starts:'2027-01-02T03:00:00Z',key:'never include'});
  assert.ok(ics.includes('DTSTART:20270102T030000Z'));
  assert.ok(ics.replaceAll('\r\n ','').includes(cityName(activity)));
  assert.ok(!ics.includes('never include'));
 }
});
