import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { statSync, readFileSync } from 'node:fs';

const root = new URL('../../../assets/', import.meta.url);

test('scene rendering can use an explicit activity instant for deterministic validation', async () => {
  const { sceneClock } = await import('./illustrated.js');
  assert.equal(sceneClock({ now: 1234 }, 9999), 1234);
  assert.equal(sceneClock({}, 9999), 9999);
  assert.equal(sceneClock({ now: Number.NaN }, 9999), 9999);
});
for (const file of ['room-nook.png','room-cafe.png','room-library.png','room-cabin.png','room-loft.png','room-garden.png','buddy-sprite.png','buddy-walk.png','buddy-frog.png','buddy-frog-walk.png','buddy-juniper.png','buddy-juniper-walk.png','poses/writer-writing.png','poses/writer-greeting.png','poses/writer-reading.png','poses/writer-drinking.png','poses/frog-writing.png','poses/frog-greeting.png','poses/frog-reading.png','poses/juniper-writing.png','poses/juniper-greeting.png','poses/juniper-reading.png','poses/writer-walk2.png','poses/frog-walk2.png','poses/juniper-walk2.png','poses/frog-drinking.png','poses/juniper-drinking.png','poses/writer-rest.png','poses/frog-rest.png','poses/juniper-rest.png','poses/writer-stretch.png','poses/frog-stretch.png']) {
  test(`${file} is a bundled original raster asset`, () => {
    const url=new URL(file,root);
    assert.ok(statSync(url).size>1000);
    assert.equal(readFileSync(url).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  });
}

test('every illustrated pose has an explicit clothing mask with matching PNG dimensions', () => {
  const poses={
    writer:['idle','walk','walk2','writing','greeting','reading','drinking','rest','stretch'],
    frog:['idle','walk','walk2','writing','greeting','reading','drinking','rest','stretch'],
    juniper:['idle','walk','walk2','writing','greeting','reading','drinking','rest']
  };
  const bases={writer:{idle:'buddy-sprite.png',walk:'buddy-walk.png'},frog:{idle:'buddy-frog.png',walk:'buddy-frog-walk.png'},juniper:{idle:'buddy-juniper.png',walk:'buddy-juniper-walk.png'}};
  for(const [character,actions] of Object.entries(poses))for(const action of actions){
    const sprite=bases[character][action]||`poses/${character}-${action}.png`;
    const image=readFileSync(new URL(sprite,root));
    const mask=readFileSync(new URL(`masks/${character}/${action}.png`,root));
    assert.ok(mask.length>100,`${character}/${action} has no mask`);
    assert.deepEqual(mask.subarray(16,24),image.subarray(16,24),`${character}/${action} mask dimensions`);
  }
});
