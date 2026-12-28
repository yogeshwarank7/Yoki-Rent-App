import { Vector3, Euler, PerspectiveCamera } from "three";
import { gsap } from "gsap";

// A single short 3D burst projected onto a small transparent canvas. No
// WebGL context, continuous render loop or full-screen texture is required.
export function celebrate(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const camera = new PerspectiveCamera(44, 620 / 300, 0.1, 30);
  camera.position.z = 9;
  camera.updateMatrixWorld();
  const colours = ["#1ab982", "#f9b448", "#ff7972", "#66ccff", "#a894f1"];
  const chips = Array.from(
    { length: window.innerWidth < 600 ? 16 : 28 },
    (_, i) => ({
      velocity: new Vector3(
        (Math.random() - 0.5) * 17,
        5 + Math.random() * 6,
        (Math.random() - 0.5) * 5,
      ),
      spin: new Euler(),
      phase: i * 2.7,
      colour: colours[i % colours.length],
    }),
  );
  const tick = { t: 0 };
  const pt = new Vector3();
  const tween = gsap.to(tick, {
    t: 1,
    duration: 1.05,
    ease: "none",
    onUpdate() {
      const t = tick.t;
      ctx.clearRect(0, 0, 620, 300);
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      for (const chip of chips) {
        chip.spin.set(7 * t + chip.phase, 4 * t, chip.phase + 6 * t);
        ctx.beginPath();
        for (const corner of [
          [-0.1, -0.2],
          [0.1, -0.2],
          [0.1, 0.2],
          [-0.1, 0.2],
        ]) {
          pt.set(corner[0], corner[1], 0)
            .applyEuler(chip.spin)
            .addScaledVector(chip.velocity, t);
          pt.y -= 1 + 10 * t * t;
          pt.project(camera);
          ctx.lineTo((pt.x + 1) * 310, (1 - pt.y) * 150);
        }
        ctx.closePath();
        ctx.fillStyle = chip.colour;
        ctx.fill();
      }
    },
  });
  return () => {
    tween.kill();
    ctx.clearRect(0, 0, 620, 300);
  };
}
