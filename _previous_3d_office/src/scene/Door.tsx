/**
 * One doorway: arched frame, hinged door (pivot at the hinge), a hanging
 * blade sign that faces the camera, a welcome mat, wall sconces and a plant
 * that perks up when you hover. The whole doorway is one big click target.
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { AdditiveBlending, Color, MeshStandardMaterial, Shape, type Group, type Mesh } from 'three';
import { useStore } from '@/state/store';
import { roomHandlers } from './roomPointer';
import { DOOR_H, DOOR_W, WALL_T, type RoomLayout } from './layout';
import { archFrame, archPanel, cylinder, roundedPlate, roundedRectPath, sphere } from './geometry';
import { mat, mix, PALETTE, shade } from './materials';
import { iconForRoomType, radialTexture, rugTexture, signTexture } from './textures';
import { runtime } from './runtime';
import { Plant } from './props/Plants';
import { Sconce } from './props/Lamps';

const OPEN_ANGLE = 1.8; // radians the door swings into the room

function damp(cur: number, target: number, lambda: number, dt: number) {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

export function Door({ layout }: { layout: RoomLayout }) {
  const { room, door } = layout;
  const accent = room.accentColor;
  const id = room.id;
  const disabled = !room.href;

  const pivot = useRef<Group>(null);
  const sign = useRef<Group>(null);
  const glowMesh = useRef<Mesh>(null);
  const excite = useRef(0);
  const state = useRef({ glow: 0, dim: 0, swing: 0, swingV: 0, wasHovered: false });

  const frameMat = useMemo(
    () => new MeshStandardMaterial({ color: mix(accent, '#ffffff', 0.35), roughness: 0.45, emissive: new Color(accent), emissiveIntensity: 0 }),
    [accent],
  );
  const panelMat = useMemo(() => new MeshStandardMaterial({ color: accent, roughness: 0.42 }), [accent]);
  const insetMat = useMemo(() => new MeshStandardMaterial({ color: shade(accent, 0.06), roughness: 0.5 }), [accent]);
  const signTex = useMemo(() => signTexture(room.label, room.name, accent, iconForRoomType(room.roomType)), [room, accent]);
  const signMat = useMemo(
    () => new MeshStandardMaterial({ map: signTex, transparent: true, roughness: 0.6, emissive: new Color('#ffffff'), emissiveMap: signTex, emissiveIntensity: 0.08 }),
    [signTex],
  );
  const glowTex = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const matTex = rugTexture('stripes', [mix(accent, '#ffffff', 0.55), accent, shade(accent, -0.1), '#ffffff']);

  // Side doors: the sign sticks out from the wall and faces the camera (+Z world).
  const isSide = Math.abs(door.normal.x) > 0.5;
  const signYaw = -layout.door.rotationY; // cancel the door's rotation so the sign faces +Z
  // put the plant on the side of the door away from the camera so it never hides the doorway
  const plantSide = Math.sin(door.rotationY) < -0.01 ? -1 : 1;

  useFrame((_, dt) => {
    const s = state.current;
    const store = useStore.getState();
    const selected = store.selectedId;
    const isHot = (store.hoveredId === id && (store.phase === 'explore' || store.phase === 'intro')) || selected === id;
    s.glow = damp(s.glow, isHot ? 1 : 0, 6, dt);
    s.dim = damp(s.dim, selected && selected !== id ? 1 : 0, 4, dt);

    // sign swing: kick on hover start, then a damped spring
    if (isHot && !s.wasHovered) s.swingV += 2.6;
    s.wasHovered = isHot;
    s.swingV += (-s.swing * 40 - s.swingV * 4.5) * dt;
    s.swing += s.swingV * dt;
    if (sign.current) sign.current.rotation.x = s.swing * 0.18;

    excite.current = damp(excite.current, store.hoveredId === id ? 1 : 0, 5, dt);
    frameMat.emissiveIntensity = s.glow * 0.45;
    signMat.emissiveIntensity = 0.08 + s.glow * 0.22;
    signMat.color.setScalar(1 - s.dim * 0.28);
    if (glowMesh.current) {
      const m = glowMesh.current.material as MeshStandardMaterial;
      m.opacity = s.glow * 0.55 * (1 - s.dim);
      glowMesh.current.scale.setScalar(1 + s.glow * 0.15);
    }
    if (pivot.current) pivot.current.rotation.y = (runtime.doors[id]?.open ?? 0) * OPEN_ANGLE;
  });

  const handlers = useMemo(() => roomHandlers(id, room.index, disabled), [id, room.index, disabled]);

  const wallFace = WALL_T / 2;
  const handleX = DOOR_W - 0.16;

  return (
    <group position={door.center} rotation-y={door.rotationY}>
      {/* arched frame trim, proud of both wall faces */}
      <mesh geometry={archFrame(DOOR_W, DOOR_H, 0.13, WALL_T + 0.1)} material={frameMat} castShadow />

      {/* hinged door: the group sits on the hinge line */}
      <group ref={pivot} position={[-DOOR_W / 2 + 0.02, 0.01, 0]}>
        <group position-x={DOOR_W / 2 - 0.02}>
          <mesh geometry={archPanel(DOOR_W - 0.05, DOOR_H - 0.02, 0.07)} material={panelMat} castShadow receiveShadow />
          {[-1, 1].map((side) => (
            <group key={side} position-z={side * 0.037} scale-z={side}>
              <mesh position-y={0.18} geometry={archPanel(DOOR_W - 0.42, DOOR_H - 0.75, 0.012, 0.006)} material={insetMat} />
              {/* porthole */}
              <mesh position={[0, DOOR_H - 0.62, 0.012]}>
                <torusGeometry args={[0.2, 0.035, 12, 32]} />
                <primitive object={mat.trim()} attach="material" />
              </mesh>
              <mesh position={[0, DOOR_H - 0.62, 0.006]} material={mat.glass()}>
                <circleGeometry args={[0.2, 32]} />
              </mesh>
            </group>
          ))}
          {/* handles on both sides */}
          {[-1, 1].map((side) => (
            <group key={side} position={[handleX - DOOR_W / 2, 1.0, side * 0.05]}>
              <mesh scale={[0.05, 0.05, 0.03]} rotation-x={Math.PI / 2} geometry={cylinder(16)} material={mat.metal()} />
              <mesh position-z={side * 0.06} scale={0.055} geometry={sphere(16)} material={mat.metal()} castShadow />
            </group>
          ))}
        </group>
        {[0.35, DOOR_H - 0.9].map((y) => (
          <mesh key={y} position={[0, y, 0]} scale={[0.025, 0.16, 0.025]} geometry={cylinder(8)} material={mat.metal()} />
        ))}
      </group>

      {/* sconces either side, lobby face */}
      {[-1, 1].map((s) => (
        <Sconce key={s} position={[s * (DOOR_W / 2 + 0.55), 2.0, wallFace + 0.02]} />
      ))}

      {/* welcome mat and hover glow on the lobby floor */}
      <mesh position={[0, 0.014, 0.75]} rotation-x={-Math.PI / 2} receiveShadow>
        <shapeGeometry args={[roundedRectPath(new Shape(), 0, 0, 1.3, 0.8, 0.16)]} />
        <meshStandardMaterial map={matTex} roughness={1} polygonOffset polygonOffsetFactor={-3} />
      </mesh>
      <mesh ref={glowMesh} position={[0, 0.02, 0.9]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[2.6, 2.2]} />
        <meshStandardMaterial
          map={glowTex}
          color={accent}
          emissive={accent}
          emissiveIntensity={0.6}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* hanging sign: side doors get a blade sign facing the camera, back doors a plaque */}
      {isSide && (
        <RoundedBox args={[0.05, 0.05, 0.85]} radius={0.02} position={[0, 2.95, wallFace + 0.42]}>
          <primitive object={mat.dark()} attach="material" />
        </RoundedBox>
      )}
      <group position={isSide ? [0, 2.95, wallFace + 0.75] : [0, 3.0, wallFace + 0.12]} rotation-y={isSide ? signYaw : 0}>
        <group ref={sign}>
          {[-0.45, 0.45].map((x) => (
            <mesh key={x} position={[x, -0.06, 0]} scale={[0.008, 0.12, 0.008]} geometry={cylinder(6)} material={mat.dark()} />
          ))}
          <group position-y={-0.32}>
            <mesh geometry={roundedPlate(1.42, 0.43, 0.05, 0.2)} material={mat.trim()} castShadow />
            <mesh position-z={0.027} material={signMat}>
              <planeGeometry args={[1.38, 0.405]} />
            </mesh>
            <mesh position-z={-0.027} rotation-y={Math.PI} material={signMat}>
              <planeGeometry args={[1.38, 0.405]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* a plant that wiggles when you hover this door */}
      <Plant
        kind={room.index % 2 ? 'snake' : 'monstera'}
        position={[plantSide * (DOOR_W / 2 + 0.75), 0, wallFace + 0.45]}
        scale={0.9}
        potColor={mix(accent, PALETTE.trim, 0.25)}
        potShape="round"
        excite={excite}
        seed={room.index + 2}
      />

      {/* invisible hit area covering door, frame, sign and mat */}
      <mesh position={[0, 1.5, 0.6]} {...handlers}>
        <boxGeometry args={[DOOR_W + 0.6, 3.1, 1.8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}
