// The sun's shadows (js/sky.js): what stands is drawn into its map about once a second, what moves every frame; the
// box a pixel is looked up in never leaves the kept map
const { test, expect } = require('./support/harness');

test('the still map is drawn about once a second under way, and always covers the box round the target', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=9' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Novosibirsk', 'RU').id);
    __t.sim(30);
    __t.render();
    const C = SKY.CAST,
      S = SKY.SHADOW,
      P = new THREE.Vector3(),
      n0 = C.drawn,
      m0 = C.move.c.x;
    let off = 0;
    for (let i = 0; i < 200; i++) {
      step(0.05);
      SKY.place(CAM.view, CAM.target);
      P.copy(CAM.target).applyMatrix4(C.still.inv).sub(C.still.c);
      off = Math.max(off, Math.abs(P.x), Math.abs(P.y));
    }
    return { drawn: C.drawn - n0, off, margin: S.MARGIN, moved: Math.abs(C.move.c.x - m0), v: TRAIN.st.v };
  });
  expect(r.v).toBeGreaterThan(10);
  // ten seconds: once a second, and once more for a segment of land built or the box outrun
  expect(r.drawn).toBeGreaterThanOrEqual(9);
  expect(r.drawn).toBeLessThan(40);
  expect(r.off).toBeLessThanOrEqual(r.margin + 0.1);
  expect(r.moved).toBeGreaterThan(50);
});

test('what moves is in the moving map only, what stands in the still one, and the camera sees both', async ({ wp }) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const C = SKY.CAST,
      L = k => C[k].light.shadow.camera.layers,
      car = STOCK.make('sov-sleeper').mesh,
      tree = LAND.slots.find(s => s.track).track,
      town = CITY.make({ style: 'russian', size: 'city', seed: 1 }, -2, 1),
      driving = new Set(town.movers.map(c => c.mesh)).size,
      onMove = town.meshes.filter(m => m.layers.mask === 1 << SKY.SHADOW.MOVE).length;
    const out = {
      car: [car.layers.test(L('still')), car.layers.test(L('move')), car.layers.test(CAM.view.layers)],
      still: [tree.layers.test(L('still')), tree.layers.test(L('move')), tree.layers.test(CAM.view.layers)],
      driving,
      onMove,
    };
    town.dispose();
    return out;
  });
  expect(r.car).toEqual([false, true, true]);
  expect(r.still).toEqual([true, false, true]);
  expect(r.driving).toBeGreaterThan(0);
  expect(r.onMove).toBe(r.driving);
});

test('a frame drawn while time stands draws the still map too, and so does the next one that moves', async ({ wp }) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const C = SKY.CAST,
      draw = () => SKY.place(CAM.view, CAM.target),
      n = [];
    draw();
    for (const dt of [0, 0, 0.001, 0.001, 0.001]) {
      T += dt;
      const a = C.drawn;
      draw();
      n.push(C.drawn - a);
    }
    SKY.fresh();
    T += 0.001;
    const a = C.drawn;
    draw();
    return { n, fresh: C.drawn - a };
  });
  expect(r.n).toEqual([1, 1, 1, 0, 0]);
  expect(r.fresh).toBe(1);
});
