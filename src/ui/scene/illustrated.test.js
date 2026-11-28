import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { statSync, readFileSync } from 'node:fs';

const root = new URL('../../../assets/', import.meta.url);
for (const file of ['room-nook.png','room-cafe.png','room-library.png','room-cabin.png','room-loft.png','room-garden.png','buddy-sprite.png','buddy-walk.png','buddy-frog.png','buddy-frog-walk.png','buddy-juniper.png','buddy-juniper-walk.png','poses/writer-writing.png','poses/writer-greeting.png','poses/writer-reading.png','poses/writer-drinking.png','poses/frog-writing.png','poses/frog-greeting.png','poses/frog-reading.png','poses/juniper-writing.png','poses/juniper-greeting.png','poses/juniper-reading.png']) {
  test(`${file} is a bundled original raster asset`, () => {
    const url=new URL(file,root);
    assert.ok(statSync(url).size>1000);
    assert.equal(readFileSync(url).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  });
}
