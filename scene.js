// The still in index.html is the finished stack, just before the loop resets. Without GSAP or with
// reduced motion, nothing here runs and visitors see that frame.

const scene = document.querySelector('.scene');
const GROUND = 450;

// Joint angles in degrees. 0 hangs straight down, negative swings right.
// t/s: thigh and shin, a/f: upper arm and forearm, B/F: back and front limb.
const STAND = { x: 0, y: 0, lean: 0, head: 0, tB: 8, sB: 0, tF: -8, sF: 0, aB: 16, fB: -12, aF: -16, fF: -12 };
const STEP_A = { y: 5, tF: -26, sF: 4, tB: 20, sB: 22, aF: 24, fF: -24, aB: -24, fB: -24 };
const STEP_B = { y: 5, tB: -26, sB: 4, tF: 20, sF: 22, aB: 24, fB: -24, aF: -24, fF: -24 };
const WINDUP = { lean: -12, aF: 110, fF: 60, aB: -40, tF: -16, tB: 14 };
const RELEASE = { lean: 10, aF: 226, fF: 8, aB: 20 };
const FOLLOW = { lean: 14, aF: 292, fF: -4 };
const WATCH = { lean: 0, aF: 344, fF: -12, aB: 16, tF: -8, tB: 8 };
const CHEER = { aF: 238, fF: -36, aB: 122, fB: 36 };
const WAVE = { aF: 238, fF: -52, aB: 16, fB: -12 };

const WORK = { x: 0, y: 41, lean: 6, head: 0, tB: -80, sB: 84, tF: -88, sF: 88, aB: -30, fB: -62, aF: -40, fF: -54 };
const SLUMP = { ...WORK, lean: 12, head: 12, aB: -36, aF: -46 };
const CATCH = { x: -70, y: 0, lean: 0, head: -6, tB: 8, sB: 0, tF: -8, sF: 0, aB: 130, fB: 10, aF: -20, fF: -16 };
const CROUCH = { y: 22, head: 0, tB: 38, sB: -76, tF: -38, sF: 76, aB: 60, fB: 20, aF: -60, fF: -20 };
const JUMP = { y: -44, tB: 26, sB: -34, tF: -26, sF: 34, aB: 122, fB: 36, aF: -122, fF: -36 };

function figure(selector) {
  const el = scene.querySelector(selector);
  const joints = {};
  el.querySelectorAll('[data-j]').forEach((j) => { joints[j.dataset.j] = j; });
  const one = (s) => el.querySelector(s);
  return { root: one('.root'), joints, face: one('.face'), smile: one('.smile'), flat: one('.flat'), held: one('.held') };
}

function tell() {
  const you = figure('#you');
  const me = figure('#me');
  const coin = scene.querySelector('#coin');
  const jarCoin = scene.querySelector('.jar-coin');
  const boxes = [...scene.querySelectorAll('.box')];
  const css = getComputedStyle(scene);
  const at = (name) => parseFloat(css.getPropertyValue(name));
  const [youX, meX, stackX, stackScale] = ['--you-x', '--me-x', '--stack-x', '--stack-scale'].map(at);

  const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { duration: 0.4, ease: 'power2.out' } });

  const pose = (who, angles, time, duration = 0.4, ease = 'power2.out') => {
    for (const [key, value] of Object.entries(angles)) {
      if (key === 'x' || key === 'y') tl.to(who.root, { [key]: value, duration, ease }, time);
      else tl.to(who.joints[key], { rotation: value, svgOrigin: '0 0', duration, ease }, time);
    }
  };
  const show = (el, time) => tl.set(el, { visibility: 'visible' }, time);
  const hide = (el, time) => tl.set(el, { visibility: 'hidden' }, time);

  // Where a held coin is, in scene units, for a given pose.
  const handAt = (x, p, arm) => {
    const rad = Math.PI / 180;
    const upper = (p.lean + p[`a${arm}`]) * rad;
    const fore = upper + p[`f${arm}`] * rad;
    return {
      x: x + p.x + 68 * Math.sin(p.lean * rad) - 40 * Math.sin(upper) - 50 * Math.sin(fore),
      y: GROUND - 104 + p.y - 68 * Math.cos(p.lean * rad) + 40 * Math.cos(upper) + 50 * Math.cos(fore),
    };
  };
  // Constant sideways speed plus gravity, so the arc reads as a real throw.
  const arc = (el, from, to, peak, time, duration) => {
    const rise = Math.sqrt(from.y - peak);
    const up = (duration * rise) / (rise + Math.sqrt(to.y - peak));
    tl.set(el, { x: from.x, y: from.y }, time)
      .to(el, { x: to.x, duration, ease: 'none' }, time)
      .to(el, { y: peak, duration: up, ease: 'power1.out' }, time)
      .to(el, { y: to.y, duration: duration - up, ease: 'power1.in' }, time + up);
  };

  // Opening frame
  const homes = boxes.map((box) => ({ x: gsap.getProperty(box, 'x'), y: gsap.getProperty(box, 'y') }));
  pose(you, { ...STAND, x: -190 }, 0, 0);
  pose(me, SLUMP, 0, 0);
  tl.set(you.root, { opacity: 0 }, 0).set(boxes, { opacity: 0 }, 0);
  hide([jarCoin, coin, me.held, me.smile], 0);
  show([me.flat, you.held], 0);
  tl.set([you.face, me.face], { x: 7 }, 0);

  // Act 1: you walk in and throw a coin
  tl.addLabel('donate', 0.01);
  tl.to(you.root, { opacity: 1, duration: 0.25 }, 'donate')
    .to(you.root, { x: 0, duration: 1.25, ease: 'none' }, 'donate');
  [STEP_A, STEP_B, STEP_A, STEP_B].forEach((step, i) => pose(you, step, 0.02 + i * 0.3, 0.29, 'sine.inOut'));
  const { x: _x, ...standStill } = STAND;
  pose(you, standStill, 1.28, 0.2);
  pose(you, WINDUP, 1.5, 0.36);
  pose(you, RELEASE, 1.92, 0.14, 'power2.in');
  const released = 2.07;
  const caught = 3.2;
  hide(you.held, released);
  show(coin, released);
  pose(you, FOLLOW, released, 0.14, 'none');
  pose(you, WATCH, released + 0.2, 0.4);
  arc(coin, handAt(youX, { ...STAND, ...RELEASE }, 'F'), handAt(meX, CATCH, 'B'), 170, released, caught - released);

  // Act 2: I look up, catch it and jump
  tl.addLabel('happy', 2.3);
  tl.to(me.face, { x: -7, duration: 0.2 }, 'happy');
  pose(me, { lean: 0, head: -6 }, 2.3, 0.22);
  pose(me, CATCH, 2.6, 0.45, 'power2.inOut');
  hide([coin, me.flat], caught);
  show([me.held, me.smile], caught);
  tl.to(me.face, { x: 0, duration: 0.2 }, caught + 0.1);
  [caught + 0.2, caught + 0.96].forEach((time) => {
    pose(me, CROUCH, time, 0.2);
    pose(me, JUMP, time + 0.2, 0.28);
    pose(me, { y: 0, tB: 8, sB: 0, tF: -8, sF: 0 }, time + 0.5, 0.24, 'power2.in');
  });
  pose(you, CHEER, caught + 0.3, 0.3);

  // Act 3: back to the desk, and boxes start shipping
  const work = 5.1;
  tl.addLabel('work', work);
  const { y: seat, ...sit } = WORK;
  pose(me, sit, work, 0.36);
  pose(me, { y: seat }, work, 0.45, 'power2.in'); // knees bend before the hips drop
  tl.to(me.face, { x: 7, duration: 0.3 }, 'work');
  pose(you, WAVE, work + 0.1, 0.4);
  hide(me.held, work + 0.5);
  show(coin, work + 0.5);
  arc(coin, handAt(meX, WORK, 'B'), { x: meX + 172, y: GROUND - 106 }, GROUND - 185, work + 0.5, 0.45);
  hide(coin, work + 0.96);
  show(jarCoin, work + 0.96);

  const typing = work + 0.6;
  tl.to(me.joints.fF, { rotation: '+=12', duration: 0.07, repeat: 69, yoyo: true, ease: 'none' }, typing)
    .to(me.joints.fB, { rotation: '-=12', duration: 0.08, repeat: 61, yoyo: true, ease: 'none' }, typing)
    .to(you.joints.fF, { rotation: '+=34', duration: 0.24, repeat: 15, yoyo: true, ease: 'sine.inOut' }, work + 0.6);

  const laptop = { x: (meX + 120 - stackX) / stackScale - 46, y: -190 };
  boxes.forEach((box, i) => {
    const time = typing + 0.45 + i * 0.52;
    tl.set(box, { opacity: 1 }, time)
      .fromTo(box, { scale: 0.25, svgOrigin: '46 35' }, { scale: 1, duration: 0.35, immediateRender: false }, time);
    arc(box, laptop, homes[i], Math.min(laptop.y, homes[i].y) - 70, time, 0.55);
  });

  // Reset: you head off, the boxes go out, and I wait for the next coin
  const leave = 10.7;
  tl.addLabel('leave', leave);
  // The same steps mirrored. The front arm adds a full turn so it swings down, not over the head.
  const mirror = (step) => Object.fromEntries(Object.entries(step).map(([k, v]) => [k, k === 'y' ? v : k === 'aF' ? 360 - v : -v]));
  tl.to(you.face, { x: -7, duration: 0.2 }, 'leave')
    .to(you.root, { x: -190, duration: 1.25, ease: 'none' }, leave + 0.1)
    .to(you.root, { opacity: 0, duration: 0.25 }, leave + 1.1);
  [STEP_A, STEP_B, STEP_A, STEP_B].forEach((step, i) => pose(you, mirror(step), leave + 0.1 + i * 0.3, 0.29, 'sine.inOut'));
  [...boxes].reverse().forEach((box, i) => {
    tl.to(box, { x: '+=140', opacity: 0, duration: 0.4, ease: 'power2.in' }, leave + 0.2 + i * 0.12);
  });
  tl.to(jarCoin, { opacity: 0, duration: 0.3 }, leave + 0.8);
  pose(me, SLUMP, leave + 0.9, 0.5, 'power2.inOut');
  hide(me.smile, leave + 1.1);
  show(me.flat, leave + 1.1);

  return tl;
}

if (window.gsap) {
  gsap.matchMedia().add(
    { motion: '(prefers-reduced-motion: no-preference)', phone: '(max-width: 40rem)' },
    ({ conditions }) => {
      if (!conditions.motion) return undefined;
      const tl = tell();
      // Only run while the scene is on screen.
      const seen = new IntersectionObserver((entries) => tl.paused(!entries.at(-1).isIntersecting), { threshold: 0.4 });
      seen.observe(scene);
      return () => seen.disconnect();
    },
  );
}
