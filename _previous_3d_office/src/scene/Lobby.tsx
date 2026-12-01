/**
 * Lobby furnishing. Every prop checks `isClearOfRoutes`, so whatever rooms are
 * configured, nothing ever stands in the character's way.
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Group } from 'three';
import { CHARACTER_START, HAS_LEFT, HAS_RIGHT, LOBBY, WALL_T, isClearOfRoutes } from './layout';
import { mat, PALETTE } from './materials';
import { cylinder, roundedPlate } from './geometry';
import { Armchair, BookStack, CoatRack, Frame, Mug, Rug, Sofa, Table, WaterCooler } from './props/Furniture';
import { FloorLamp } from './props/Lamps';
import { LowCabinet, ShelfTop } from './props/Office';
import { Plant } from './props/Plants';
import { SITE } from '@/config/destinations';
import { textOn } from '@/theme/theme';
import { BODY_FONT, HEADING_FONT } from './textures';

function clear(x: number, z: number, r = 0.9) {
  return isClearOfRoutes(x, z, r);
}

/** A friendly wall clock whose hands actually move. */
function Clock({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const hour = useRef<Group>(null);
  const minute = useRef<Group>(null);
  useFrame(() => {
    const d = new Date();
    const m = d.getMinutes() + d.getSeconds() / 60;
    const h = (d.getHours() % 12) + m / 60;
    if (minute.current) minute.current.rotation.z = -(m / 60) * Math.PI * 2;
    if (hour.current) hour.current.rotation.z = -(h / 12) * Math.PI * 2;
  });
  return (
    <group position={position} rotation-y={rotation}>
      <mesh rotation-x={Math.PI / 2} scale={[0.36, 0.06, 0.36]} geometry={cylinder(40)} material={mat.plastic(PALETTE.coral)} castShadow />
      <mesh position-z={0.032} rotation-x={Math.PI / 2} scale={[0.31, 0.01, 0.31]} geometry={cylinder(40)} material={mat.trim()} />
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[Math.sin((i / 12) * Math.PI * 2) * 0.25, Math.cos((i / 12) * Math.PI * 2) * 0.25, 0.04]} scale={i % 3 ? 0.012 : 0.02} material={mat.dark()}>
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
      ))}
      <group ref={hour} position-z={0.045}>
        <mesh position-y={0.08} scale={[0.022, 0.16, 0.01]} material={mat.dark()}>
          <boxGeometry />
        </mesh>
      </group>
      <group ref={minute} position-z={0.05}>
        <mesh position-y={0.11} scale={[0.016, 0.22, 0.01]} material={mat.dark()}>
          <boxGeometry />
        </mesh>
      </group>
    </group>
  );
}

/** Brand lettering painted on a rounded board. */
function BrandBoard({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    const draw = () => {
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = PALETTE.teal;
      ctx.beginPath();
      ctx.roundRect(4, 4, c.width - 8, c.height - 8, 120);
      ctx.fill();
      ctx.fillStyle = textOn(PALETTE.teal);
      ctx.textAlign = 'center';
      ctx.font = `600 120px ${HEADING_FONT}`;
      ctx.fillText(SITE.brand, c.width / 2, 150);
      ctx.font = `700 40px ${BODY_FONT}`;
      ctx.globalAlpha = 0.8;
      ctx.fillText(SITE.tagline.toUpperCase(), c.width / 2, 208);
      t.needsUpdate = true;
    };
    draw();
    void document.fonts?.ready.then(draw);
    return t;
  }, []);
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={roundedPlate(1.6, 0.42, 0.04, 0.2)} material={mat.trim()} />
      <mesh position-z={0.022}>
        <planeGeometry args={[1.56, 0.39]} />
        <meshStandardMaterial map={tex} transparent roughness={0.6} />
      </mesh>
    </group>
  );
}

export function Lobby() {
  const wallIn = WALL_T / 2 + 0.02;
  const L = LOBBY;
  return (
    <group>
      <Rug position={[CHARACTER_START.x, 0, CHARACTER_START.z - 0.5]} w={5.2} round pattern="border" colors={[PALETTE.rugBeige, PALETTE.rugBorder, PALETTE.rugLine]} />

      {/* reading nook, front-left */}
      {clear(L.minX + 1.2, L.maxZ - 1.6, 1.2) && (
        <>
          <Sofa position={[L.minX + 0.9, 0, L.maxZ - 1.6]} rotation={Math.PI / 2} w={1.9} color={PALETTE.seat} pillow={PALETTE.yellow} />
          <Table position={[L.minX + 1.95, 0, L.maxZ - 1.6]} rx={0.34} rz={0.34} h={0.45} />
          <BookStack position={[L.minX + 1.9, 0.45, L.maxZ - 1.7]} />
          <Mug position={[L.minX + 2.1, 0.45, L.maxZ - 1.45]} color={PALETTE.teal} />
        </>
      )}
      {clear(L.minX + 0.6, L.maxZ - 0.45, 0.6) && <Plant kind="palm" position={[L.minX + 0.6, 0, L.maxZ - 0.45]} scale={1.1} potColor={PALETTE.pot} seed={41} />}

      {/* front-right: armchair, lamp and a big plant */}
      {clear(L.maxX - 2.2, L.maxZ - 0.95, 1.0) && <Armchair position={[L.maxX - 2.2, 0, L.maxZ - 0.95]} rotation={Math.PI + 0.5} color={PALETTE.seatDark} />}
      {clear(L.maxX - 0.6, L.maxZ - 0.45, 0.6) && <Plant kind="palm" position={[L.maxX - 0.6, 0, L.maxZ - 0.45]} scale={1.15} potColor={PALETTE.pot} seed={42} />}
      {clear(L.maxX - 3.2, L.maxZ - 0.45, 0.5) && <FloorLamp position={[L.maxX - 3.2, 0, L.maxZ - 0.45]} shade={PALETTE.cream} />}

      {/* back corners */}
      {clear(L.minX + 0.65, L.minZ + 0.65, 0.7) && <CoatRack position={[L.minX + 0.65, 0, L.minZ + 0.65]} />}
      {clear(L.maxX - 0.65, L.minZ + 0.65, 0.7) && <WaterCooler position={[L.maxX - 0.65, 0, L.minZ + 0.65]} rotation={-0.6} />}
      {[-1, 1].map((s) =>
        clear(s * 3.8, L.minZ + 0.45, 0.8) ? (
          <group key={s}>
            <LowCabinet position={[s * 3.8, 0, L.minZ + 0.4]} w={1.8} seed={80 + s} />
            <ShelfTop position={[s * 3.8, 0.6, L.minZ + 0.4]} w={1.7} seed={s > 0 ? 10 : 11} />
          </group>
        ) : null,
      )}

      {/* walls: art, clock, brand */}
      {HAS_LEFT && <Frame position={[LOBBY.minX + wallIn, 1.65, LOBBY.maxZ - 2.3]} rotation={Math.PI / 2} w={0.7} h={0.9} seed={3} />}
      {HAS_RIGHT && <Clock position={[LOBBY.maxX - wallIn, 1.85, LOBBY.maxZ - 2.3]} rotation={-Math.PI / 2} />}
      {HAS_RIGHT && <Frame position={[LOBBY.maxX - wallIn, 1.55, LOBBY.minZ + 2.6]} rotation={-Math.PI / 2} w={0.6} h={0.75} seed={5} colors={[PALETTE.lavender, PALETTE.sky, PALETTE.yellow, PALETTE.sage]} />}
      {HAS_LEFT && <BrandBoard position={[LOBBY.minX + wallIn, 2.35, LOBBY.minZ + 2.6]} rotation={Math.PI / 2} />}

    </group>
  );
}
