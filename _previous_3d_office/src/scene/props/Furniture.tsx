import { useLayoutEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { Color, InstancedMesh, Object3D, Shape, ShapeGeometry, type Texture } from 'three';
import { cylinder, roundedPlate, roundedRectPath, sphere } from '../geometry';
import { mat, PALETTE, shade } from '../materials';
import { artTexture, rugTexture, screenTexture, type RugPattern, type ScreenKind } from '../textures';

type V3 = [number, number, number];
interface Placed {
  position?: V3;
  rotation?: number;
}

/** Rounded desk with a thick soft top and tapered legs. */
export function Desk({
  position,
  rotation = 0,
  w = 1.9,
  d = 0.85,
  h = 0.76,
  top = PALETTE.desk,
  legs = PALETTE.ink,
  drawers,
}: Placed & { w?: number; d?: number; h?: number; top?: string; legs?: string; drawers?: string }) {
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[w, 0.06, d]} radius={0.025} smoothness={3} position-y={h - 0.03} castShadow receiveShadow>
        <primitive object={top === PALETTE.honey ? mat.wood() : top === PALETTE.birch ? mat.birch() : mat.plastic(top)} attach="material" />
      </RoundedBox>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}${sz}`}
            position={[sx * (w / 2 - 0.1), (h - 0.07) / 2, sz * (d / 2 - 0.1)]}
            scale={[0.03, h - 0.07, 0.03]}
            geometry={cylinder(10)}
            material={legs === PALETTE.metalGrey ? mat.metal(legs) : mat.plastic(legs)}
            castShadow
          />
        )),
      )}
      {drawers && (
        <RoundedBox args={[0.5, 0.5, d - 0.12]} radius={0.05} smoothness={3} position={[w / 2 - 0.35, h - 0.34, 0]} castShadow>
          <primitive object={mat.plastic(drawers)} attach="material" />
        </RoundedBox>
      )}
    </group>
  );
}

/** Rolling task chair: padded seat and tall back, armrests, five-star base. */
export function OfficeChair({ position, rotation = 0, color = PALETTE.seat }: Placed & { color?: string }) {
  const cloth = mat.plastic(color);
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[0.54, 0.13, 0.52]} radius={0.06} smoothness={4} position-y={0.48} castShadow>
        <primitive object={cloth} attach="material" />
      </RoundedBox>
      <RoundedBox args={[0.52, 0.62, 0.12]} radius={0.06} smoothness={4} position={[0, 0.88, -0.25]} rotation-x={-0.1} castShadow>
        <primitive object={cloth} attach="material" />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.3, 0, 0]}>
          <RoundedBox args={[0.07, 0.05, 0.34]} radius={0.022} smoothness={3} position={[0, 0.7, -0.02]} castShadow>
            <primitive object={mat.dark()} attach="material" />
          </RoundedBox>
          <mesh position={[0, 0.6, -0.08]} scale={[0.02, 0.18, 0.02]} geometry={cylinder(8)} material={mat.dark()} />
        </group>
      ))}
      <mesh position-y={0.29} scale={[0.03, 0.36, 0.03]} geometry={cylinder(10)} material={mat.dark()} />
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation-y={(i / 5) * Math.PI * 2}>
          <mesh position={[0, 0.08, 0.15]} rotation-x={Math.PI / 2} scale={[0.025, 0.3, 0.025]} geometry={cylinder(8)} material={mat.dark()} />
          <mesh position={[0, 0.04, 0.29]} scale={0.04} geometry={sphere(10)} material={mat.dark()} />
        </group>
      ))}
    </group>
  );
}

/** Scandinavian shell chair with wooden legs. */
export function ShellChair({ position, rotation = 0, color = PALETTE.lavender }: Placed & { color?: string }) {
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[0.5, 0.09, 0.48]} radius={0.04} smoothness={4} position-y={0.46} castShadow>
        <primitive object={mat.plastic(color)} attach="material" />
      </RoundedBox>
      <RoundedBox args={[0.5, 0.42, 0.08]} radius={0.04} smoothness={4} position={[0, 0.72, -0.22]} rotation-x={-0.18} castShadow>
        <primitive object={mat.plastic(color)} attach="material" />
      </RoundedBox>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}${sz}`}
            position={[sx * 0.19, 0.21, sz * 0.17]}
            rotation={[sz * 0.12, 0, -sx * 0.12]}
            scale={[0.022, 0.44, 0.022]}
            geometry={cylinder(8)}
            material={mat.wood()}
          />
        )),
      )}
    </group>
  );
}

/** Puffy sofa with chunky cushions. */
export function Sofa({ position, rotation = 0, w = 2.0, color = PALETTE.coral, pillow = PALETTE.yellow }: Placed & { w?: number; color?: string; pillow?: string }) {
  const c = mat.fabric(color);
  const dark = mat.fabric(shade(color, -0.06));
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[w, 0.32, 0.88]} radius={0.12} smoothness={4} position-y={0.26} castShadow receiveShadow>
        <primitive object={dark} attach="material" />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[w / 2 - 0.2, 0.16, 0.66]} radius={0.07} smoothness={4} position={[s * (w / 4 - 0.02), 0.47, 0.07]} castShadow>
          <primitive object={c} attach="material" />
        </RoundedBox>
      ))}
      <RoundedBox args={[w, 0.6, 0.24]} radius={0.11} smoothness={4} position={[0, 0.62, -0.33]} castShadow>
        <primitive object={c} attach="material" />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.22, 0.42, 0.88]} radius={0.1} smoothness={4} position={[s * (w / 2 - 0.05), 0.5, 0]} castShadow>
          <primitive object={c} attach="material" />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.42, 0.36, 0.14]} radius={0.07} smoothness={4} position={[-w / 2 + 0.42, 0.7, -0.16]} rotation={[-0.25, 0.25, 0.08]} castShadow>
        <primitive object={mat.fabric(pillow)} attach="material" />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.12), 0.05, 0.3]} scale={[0.04, 0.1, 0.04]} geometry={cylinder(8)} material={mat.woodDark()} />
      ))}
    </group>
  );
}

export function Armchair({ position, rotation = 0, color = PALETTE.sky }: Placed & { color?: string }) {
  return <Sofa position={position} rotation={rotation} w={1.05} color={color} pillow={PALETTE.cream} />;
}

/** Bean bag: a squashed blob with a dimple. */
export function BeanBag({ position, rotation = 0, color = PALETTE.coral }: Placed & { color?: string }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position-y={0.28} scale={[0.55, 0.32, 0.55]} geometry={sphere(28)} material={mat.fabric(color)} castShadow receiveShadow />
      <mesh position={[0, 0.5, -0.2]} scale={[0.45, 0.3, 0.25]} geometry={sphere(20)} material={mat.fabric(shade(color, -0.04))} castShadow />
    </group>
  );
}

/** Oval or round table on a single pedestal. */
export function Table({
  position,
  rotation = 0,
  rx = 0.5,
  rz = 0.5,
  h = 0.74,
  top = PALETTE.honey,
  base = PALETTE.trim,
}: Placed & { rx?: number; rz?: number; h?: number; top?: string; base?: string }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position-y={h - 0.035} scale={[rx, 0.07, rz]} geometry={cylinder(40)} material={top === PALETTE.honey ? mat.wood() : mat.plastic(top)} castShadow receiveShadow />
      <mesh position-y={h - 0.075} scale={[rx * 0.96, 0.02, rz * 0.96]} geometry={cylinder(40)} material={mat.woodDark()} />
      <mesh position-y={(h - 0.07) / 2} scale={[0.07, h - 0.07, 0.07]} geometry={cylinder(14)} material={mat.plastic(base)} castShadow />
      <mesh position-y={0.025} scale={[Math.min(rx, rz) * 0.6, 0.05, Math.min(rx, rz) * 0.6]} geometry={cylinder(28)} material={mat.plastic(base)} castShadow />
    </group>
  );
}

/** Bookshelf with randomly coloured, instanced books. */
export function Bookshelf({
  position,
  rotation = 0,
  w = 1.6,
  h = 2.1,
  d = 0.38,
  color = PALETTE.trim,
  bookColors = [PALETTE.coral, PALETTE.teal, PALETTE.yellow, PALETTE.sky, PALETTE.lavender, PALETTE.sage, PALETTE.pink],
  seed = 3,
}: Placed & { w?: number; h?: number; d?: number; color?: string; bookColors?: readonly string[]; seed?: number }) {
  const shelves = 4;
  const gap = (h - 0.1) / shelves;
  const ref = useRef<InstancedMesh>(null);
  const books = useMemo(() => {
    let s = seed * 9301 + 49297;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const list: { x: number; y: number; w: number; h: number; tilt: number; c: string }[] = [];
    for (let k = 0; k < shelves; k++) {
      let x = -w / 2 + 0.08;
      const y = 0.06 + k * gap + 0.025;
      while (x < w / 2 - 0.12) {
        if (r() < 0.12) {
          x += 0.15 + r() * 0.2;
          continue;
        }
        const bw = 0.035 + r() * 0.04;
        const bh = gap * (0.55 + r() * 0.3);
        list.push({ x: x + bw / 2, y, w: bw, h: bh, tilt: r() < 0.08 ? 0.25 : 0, c: bookColors[Math.floor(r() * bookColors.length)]! });
        x += bw + 0.006;
      }
    }
    return list;
  }, [w, gap, seed, bookColors]);

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new Object3D();
    const c = new Color();
    books.forEach((b, i) => {
      o.position.set(b.x, b.y + b.h / 2, 0.02);
      o.rotation.set(0, 0, b.tilt);
      o.scale.set(b.w, b.h, d * 0.72);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(b.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [books, d]);

  const frame = mat.plastic(color);
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[w, h, 0.04]} radius={0.015} smoothness={2} position={[0, h / 2, -d / 2 + 0.02]} receiveShadow>
        <primitive object={mat.plastic(shade(color, -0.05))} attach="material" />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.05, h, d]} radius={0.02} smoothness={2} position={[s * (w / 2 - 0.025), h / 2, 0]} castShadow>
          <primitive object={frame} attach="material" />
        </RoundedBox>
      ))}
      {Array.from({ length: shelves + 1 }, (_, k) => (
        <RoundedBox key={k} args={[w, 0.05, d]} radius={0.02} smoothness={2} position={[0, 0.035 + k * gap, 0]} castShadow receiveShadow>
          <primitive object={frame} attach="material" />
        </RoundedBox>
      ))}
      <instancedMesh ref={ref} args={[undefined, undefined, books.length]} castShadow>
        <boxGeometry />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
    </group>
  );
}

/** Desktop monitor with a drawn screen. */
export function Monitor({
  position,
  rotation = 0,
  kind = 'design',
  accent = PALETTE.coral,
  w = 0.62,
  h = 0.4,
}: Placed & { kind?: ScreenKind; accent?: string; w?: number; h?: number }) {
  const tex = screenTexture(kind, accent);
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[w + 0.05, h + 0.05, 0.04]} radius={0.018} smoothness={3} position-y={0.22 + h / 2} castShadow>
        <primitive object={mat.dark()} attach="material" />
      </RoundedBox>
      <mesh position={[0, 0.22 + h / 2, 0.021]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.55} roughness={0.35} toneMapped />
      </mesh>
      <mesh position={[0, 0.12, -0.03]} scale={[0.025, 0.22, 0.025]} geometry={cylinder(8)} material={mat.dark()} />
      <mesh position={[0, 0.008, -0.03]} scale={[0.12, 0.016, 0.09]} geometry={cylinder(20)} material={mat.dark()} />
    </group>
  );
}

/** A wall-mounted screen (no stand). */
export function WallScreen({ position, rotation = 0, kind = 'line', accent = PALETTE.sky, w = 2.4, h = 1.35 }: Placed & { kind?: ScreenKind; accent?: string; w?: number; h?: number }) {
  const tex = screenTexture(kind, accent);
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={roundedPlate(w + 0.12, h + 0.12, 0.06, 0.08)} material={mat.dark()} castShadow />
      <mesh position-z={0.032}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Rug: rounded rectangle or circle with a drawn pattern. */
export function Rug({
  position,
  rotation = 0,
  w = 3,
  d = 2,
  pattern = 'rings',
  colors,
  round = false,
}: Placed & { w?: number; d?: number; pattern?: RugPattern; colors: readonly string[]; round?: boolean }) {
  const tex = rugTexture(pattern, colors, round);
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position-y={0.012} rotation-x={-Math.PI / 2} receiveShadow>
        {round ? <circleGeometry args={[w / 2, 64]} /> : <primitive object={roundedRectRugGeometry(w, d)} attach="geometry" />}
        <meshStandardMaterial map={tex} roughness={1} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  );
}

const rugGeometries = new Map<string, ShapeGeometry>();
/** Rounded-rectangle rug with UVs spanning 0..1, so the drawn pattern fits the whole rug. */
function roundedRectRugGeometry(w: number, d: number) {
  const key = `${w}|${d}`;
  let g = rugGeometries.get(key);
  if (!g) {
    g = new ShapeGeometry(roundedRectPath(new Shape(), 0, 0, w, d, Math.min(w, d) * 0.18), 12);
    const pos = g.getAttribute('position');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / d + 0.5);
    uv.needsUpdate = true;
    rugGeometries.set(key, g);
  }
  return g;
}

/** Framed picture. */
export function Frame({
  position,
  rotation = 0,
  w = 0.6,
  h = 0.75,
  seed = 1,
  colors = [PALETTE.coral, PALETTE.yellow, PALETTE.teal, PALETTE.sky],
  frame = PALETTE.honey,
}: Placed & { w?: number; h?: number; seed?: number; colors?: readonly string[]; frame?: string }) {
  const tex = artTexture(seed, colors);
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={roundedPlate(w, h, 0.04, 0.03)} material={frame === PALETTE.honey ? mat.wood() : mat.plastic(frame)} castShadow />
      <mesh position-z={0.022}>
        <planeGeometry args={[w - 0.08, h - 0.08]} />
        <meshStandardMaterial map={tex} roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Easel with a painting in progress. */
export function Easel({ position, rotation = 0, accent = PALETTE.coral }: Placed & { accent?: string }) {
  const tex = artTexture(4, [accent, PALETTE.yellow, PALETTE.teal, PALETTE.sky]);
  return (
    <group position={position} rotation-y={rotation}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.28, 0.85, 0.05]} rotation-z={s * 0.12} scale={[0.03, 1.75, 0.03]} geometry={cylinder(8)} material={mat.wood()} castShadow />
      ))}
      <mesh position={[0, 0.8, -0.28]} rotation-x={-0.35} scale={[0.03, 1.7, 0.03]} geometry={cylinder(8)} material={mat.wood()} />
      <RoundedBox args={[0.7, 0.05, 0.08]} radius={0.02} position={[0, 0.82, 0.1]} castShadow>
        <primitive object={mat.wood()} attach="material" />
      </RoundedBox>
      <group position={[0, 1.22, 0.1]} rotation-x={-0.1}>
        <mesh geometry={roundedPlate(0.66, 0.78, 0.04, 0.02)} material={mat.trim()} castShadow />
        <mesh position-z={0.022}>
          <planeGeometry args={[0.6, 0.72]} />
          <meshStandardMaterial map={tex} roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

/** Mobile whiteboard on a stand. */
export function Whiteboard({ position, rotation = 0, map }: Placed & { map: Texture }) {
  return (
    <group position={position} rotation-y={rotation}>
      <group position-y={1.35}>
        <mesh geometry={roundedPlate(1.9, 1.2, 0.05, 0.06)} material={mat.plastic(PALETTE.trim)} castShadow />
        <mesh position-z={0.027}>
          <planeGeometry args={[1.8, 1.1]} />
          <meshStandardMaterial map={map} roughness={0.3} />
        </mesh>
        <RoundedBox args={[1.2, 0.04, 0.1]} radius={0.015} position={[0, -0.62, 0.05]}>
          <primitive object={mat.plastic(PALETTE.charcoal)} attach="material" />
        </RoundedBox>
        {[PALETTE.coral, PALETTE.teal, PALETTE.lavender].map((c, i) => (
          <mesh key={c} position={[-0.3 + i * 0.12, -0.59, 0.07]} rotation-z={Math.PI / 2} scale={[0.015, 0.1, 0.015]} geometry={cylinder(8)} material={mat.plastic(c)} />
        ))}
      </group>
      {[-1, 1].map((s) => (
        <group key={s} position-x={s * 0.85}>
          <mesh position-y={0.8} scale={[0.03, 1.6, 0.03]} geometry={cylinder(8)} material={mat.plastic(PALETTE.charcoal)} castShadow />
          <mesh position-y={0.06} rotation-x={Math.PI / 2} scale={[0.03, 0.5, 0.03]} geometry={cylinder(8)} material={mat.plastic(PALETTE.charcoal)} />
          {[-1, 1].map((z) => (
            <mesh key={z} position={[0, 0.03, z * 0.24]} scale={0.035} geometry={sphere(10)} material={mat.dark()} />
          ))}
        </group>
      ))}
    </group>
  );
}

/** Small decorative items. */
export function Mug({ position, color = PALETTE.coral }: { position: V3; color?: string }) {
  return (
    <group position={position}>
      <mesh position-y={0.05} scale={[0.04, 0.1, 0.04]} geometry={cylinder(14)} material={mat.ceramic(color)} castShadow />
      <mesh position={[0.045, 0.05, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.022, 0.007, 8, 14]} />
        <primitive object={mat.ceramic(color)} attach="material" />
      </mesh>
    </group>
  );
}

export function BookStack({ position, rotation = 0, colors = [PALETTE.teal, PALETTE.yellow, PALETTE.coral] }: Placed & { colors?: readonly string[] }) {
  return (
    <group position={position} rotation-y={rotation}>
      {colors.map((c, i) => (
        <RoundedBox key={i} args={[0.26 - i * 0.02, 0.045, 0.19 - i * 0.01]} radius={0.01} position={[0, 0.023 + i * 0.047, 0]} rotation-y={(i - 1) * 0.15} castShadow>
          <primitive object={mat.plastic(c)} attach="material" />
        </RoundedBox>
      ))}
    </group>
  );
}

export function Keyboard({ position, rotation = 0 }: Placed) {
  return (
    <RoundedBox args={[0.42, 0.02, 0.14]} radius={0.008} position={position} rotation-y={rotation}>
      <primitive object={mat.plastic(PALETTE.trim)} attach="material" />
    </RoundedBox>
  );
}

/** Sticky-note board. */
export function CorkBoard({ position, rotation = 0, w = 1.2, h = 0.8, seed = 2 }: Placed & { w?: number; h?: number; seed?: number }) {
  const notes = useMemo(() => {
    const cols = [PALETTE.yellow, PALETTE.pink, PALETTE.sage, PALETTE.sky, PALETTE.coral, PALETTE.lavender];
    let s = seed;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: 9 }, (_, i) => ({
      x: -w / 2 + 0.17 + (i % 4) * ((w - 0.34) / 3) + (r() - 0.5) * 0.05,
      y: h / 2 - 0.18 - Math.floor(i / 4) * 0.24 + (r() - 0.5) * 0.04,
      rot: (r() - 0.5) * 0.25,
      c: cols[i % cols.length]!,
    }));
  }, [w, h, seed]);
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={roundedPlate(w, h, 0.04, 0.04)} material={mat.wood()} />
      <mesh position-z={0.021}>
        <planeGeometry args={[w - 0.08, h - 0.08]} />
        <meshStandardMaterial color="#d9d9d7" roughness={1} />
      </mesh>
      {notes.map((n, i) => (
        <group key={i} position={[n.x, n.y, 0.028]} rotation-z={n.rot}>
          <mesh>
            <planeGeometry args={[0.16, 0.16]} />
            <primitive object={mat.plastic(n.c)} attach="material" />
          </mesh>
          <mesh position={[0, 0.06, 0.01]} scale={0.014} geometry={sphere(8)} material={mat.plastic(PALETTE.coral)} />
        </group>
      ))}
    </group>
  );
}

export function CoatRack({ position, rotation = 0 }: Placed) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position-y={0.9} scale={[0.035, 1.8, 0.035]} geometry={cylinder(10)} material={mat.wood()} castShadow />
      <mesh position-y={0.02} scale={[0.22, 0.04, 0.22]} geometry={cylinder(24)} material={mat.wood()} castShadow />
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation-y={(i / 4) * Math.PI * 2}>
          <mesh position={[0, 1.66, 0.08]} rotation-x={0.8} scale={[0.02, 0.2, 0.02]} geometry={cylinder(8)} material={mat.wood()} />
          <mesh position={[0, 1.73, 0.15]} scale={0.035} geometry={sphere(10)} material={mat.wood()} />
        </group>
      ))}
      <mesh position={[0.06, 1.35, 0.17]} rotation-z={0.1} scale={[0.22, 0.42, 0.1]} geometry={sphere(16)} material={mat.fabric(PALETTE.yellow)} castShadow />
      <mesh position={[0, 1.76, 0]} scale={[0.17, 0.08, 0.17]} geometry={sphere(16)} material={mat.fabric(PALETTE.teal)} />
    </group>
  );
}

export function WaterCooler({ position, rotation = 0 }: Placed) {
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[0.38, 0.95, 0.38]} radius={0.06} smoothness={3} position-y={0.475} castShadow>
        <primitive object={mat.plastic(PALETTE.trim)} attach="material" />
      </RoundedBox>
      <mesh position-y={1.18} scale={[0.15, 0.42, 0.15]} geometry={cylinder(20)} castShadow>
        <meshPhysicalMaterial color="#e3e8ea" transparent opacity={0.7} roughness={0.1} clearcoat={1} />
      </mesh>
      <mesh position-y={1.4} scale={[0.15, 0.08, 0.15]} geometry={sphere(16)}>
        <meshPhysicalMaterial color="#e3e8ea" transparent opacity={0.7} roughness={0.1} />
      </mesh>
      <mesh position={[0, 0.7, 0.2]} scale={[0.04, 0.04, 0.04]} geometry={sphere(10)} material={mat.plastic(PALETTE.coral)} />
    </group>
  );
}

/** Rounded bench with a cushion. */
export function Bench({ position, rotation = 0, w = 1.4, color = PALETTE.teal }: Placed & { w?: number; color?: string }) {
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[w, 0.1, 0.42]} radius={0.04} position-y={0.4} castShadow receiveShadow>
        <primitive object={mat.wood()} attach="material" />
      </RoundedBox>
      <RoundedBox args={[w - 0.1, 0.09, 0.38]} radius={0.04} position-y={0.48} castShadow>
        <primitive object={mat.fabric(color)} attach="material" />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.08, 0.36, 0.36]} radius={0.03} position={[s * (w / 2 - 0.12), 0.18, 0]} castShadow>
          <primitive object={mat.wood()} attach="material" />
        </RoundedBox>
      ))}
    </group>
  );
}
