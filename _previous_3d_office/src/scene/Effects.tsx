/** Small, tasteful particle effects: entry confetti and floating dust in the sunlight. */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { Color, DoubleSide, InstancedMesh, Object3D } from 'three';
import type { QualityTier } from '@/services/capabilities';
import { QUALITY } from '@/services/capabilities';
import { mix, PALETTE } from './materials';
import { runtime } from './runtime';

interface Piece {
  p: [number, number, number];
  v: [number, number, number];
  r: [number, number, number];
  w: [number, number, number];
  s: number;
}

/** A playful burst of paper confetti when the character crosses the threshold. */
export function Confetti({ id, origin, accent, quality }: { id: string; origin: [number, number, number]; accent: string; quality: QualityTier }) {
  const count = Math.round(90 * QUALITY[quality].particles) + 20;
  const mesh = useRef<InstancedMesh>(null);
  const pieces = useRef<Piece[]>([]);
  const t = useRef(-1);
  const o = useMemo(() => new Object3D(), []);
  const colors = useMemo(() => [accent, PALETTE.yellow, mix(accent, '#fff', 0.5), PALETTE.teal, PALETTE.pink], [accent]);

  useFrame((_, dtRaw) => {
    const m = mesh.current;
    if (!m) return;
    const dt = Math.min(dtRaw, 1 / 30);
    const r = runtime.rooms[id];
    if (r && r.sparkle > 0 && t.current < 0) {
      // launch
      t.current = 0;
      r.sparkle = 0;
      const c = new Color();
      pieces.current = Array.from({ length: count }, (_, i) => {
        const a = Math.random() * Math.PI * 2;
        const sp = 1.2 + Math.random() * 2.2;
        m.setColorAt(i, c.set(colors[i % colors.length]!));
        return {
          p: [origin[0] + (Math.random() - 0.5) * 0.6, 1.2 + Math.random() * 0.5, origin[2] + (Math.random() - 0.5) * 0.4],
          v: [Math.cos(a) * sp * 0.7, 3 + Math.random() * 2.5, Math.sin(a) * sp * 0.7 - 1.2],
          r: [Math.random() * 6, Math.random() * 6, Math.random() * 6],
          w: [(Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12],
          s: 0.06 + Math.random() * 0.05,
        };
      });
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.visible = true;
    }
    if (t.current < 0) return;
    t.current += dt;
    pieces.current.forEach((pc, i) => {
      pc.v[1] -= 6.5 * dt;
      // air drag: paper flutters down slowly
      const drag = Math.exp(-2.2 * dt);
      pc.v[0] *= drag;
      pc.v[2] *= drag;
      if (pc.v[1] < -1.2) pc.v[1] = -1.2;
      pc.p[0] += pc.v[0] * dt;
      pc.p[1] = Math.max(0.02, pc.p[1] + pc.v[1] * dt);
      pc.p[2] += pc.v[2] * dt;
      pc.r[0] += pc.w[0] * dt;
      pc.r[1] += pc.w[1] * dt;
      pc.r[2] += pc.w[2] * dt;
      o.position.set(...pc.p);
      o.rotation.set(...pc.r);
      const fade = t.current > 2.6 ? Math.max(0, 1 - (t.current - 2.6) / 0.6) : 1;
      o.scale.set(pc.s * fade, pc.s * 0.6 * fade, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    if (t.current > 3.3) {
      t.current = -1;
      m.visible = false;
    }
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} visible={false} frustumCulled={false}>
      <planeGeometry />
      <meshStandardMaterial side={DoubleSide} roughness={0.8} />
    </instancedMesh>
  );
}

/** Lazy dust motes drifting in the warm light. */
export function Dust({ w, d, quality }: { w: number; d: number; quality: QualityTier }) {
  const n = Math.round(26 * QUALITY[quality].particles);
  if (n < 6) return null;
  return (
    <Sparkles
      count={n}
      scale={[w * 0.8, 2.2, d * 0.8]}
      position={[0, 1.4, 0]}
      size={2.2}
      speed={0.18}
      opacity={0.45}
      color="#fff1cf"
      noise={0.6}
    />
  );
}
