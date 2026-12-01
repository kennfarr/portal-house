/**
 * A room's shell: painted wainscoting, its own light, a clickable floor, the
 * entry confetti and the furniture set chosen by `roomType`.
 */
import { useMemo, useRef, type ComponentType } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Color, type PointLight } from 'three';
import type { RoomType } from '@/types/config';
import { mix, mat, PALETTE, themeState } from './materials';
import { WALL_T, type RoomLayout } from './layout';
import { runtime } from './runtime';
import { roomHandlers } from './roomPointer';
import { useStore } from '@/state/store';
import { CreativeOffice } from './rooms/CreativeOffice';
import { AnalyticsStudio } from './rooms/AnalyticsStudio';
import { CollaborationLounge } from './rooms/CollaborationLounge';
import { TradingRoom } from './rooms/TradingRoom';
import type { InteriorProps } from './rooms/types';
import { Confetti, Dust } from './Effects';

const INTERIORS: Record<RoomType, ComponentType<InteriorProps>> = {
  'creative-office': CreativeOffice,
  'analytics-studio': AnalyticsStudio,
  'trading-room': TradingRoom,
  'collaboration-room': CollaborationLounge,
};

function Wainscot({ length, color, position, rotation = 0 }: { length: number; color: string; position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[length, 0.9, 0.03]} radius={0.012} smoothness={2} position-y={0.45} receiveShadow>
        <primitive object={mat.fabric(color)} attach="material" />
      </RoundedBox>
      <RoundedBox args={[length, 0.06, 0.06]} radius={0.02} smoothness={2} position={[0, 0.92, 0.01]}>
        <primitive object={mat.trim()} attach="material" />
      </RoundedBox>
    </group>
  );
}

export function Room({ layout }: { layout: RoomLayout }) {
  const { room, width: w, depth: d, openSide } = layout;
  const accent = room.accentColor;
  const closed: 1 | -1 = openSide === 0 ? 1 : (-openSide as 1 | -1);
  const Interior = INTERIORS[room.roomType] ?? CreativeOffice;
  const light = useRef<PointLight>(null);
  const handlers = useMemo(() => roomHandlers(room.id, room.index, !room.href), [room]);
  const lightColor = useMemo(() => new Color(themeState.current === 'dark' ? '#ffd6a6' : mix(accent, '#fff6ec', 0.88)), [accent]);
  const paintColor = mix(accent, PALETTE.wall, 0.82);
  const inner = WALL_T / 2 + 0.016;
  const hover = useRef(0);
  const quality = useStore((s) => s.quality);
  // evenings need more lamp light in each room
  const base = themeState.current === 'dark' ? 9 : 5;

  useFrame((_, dt) => {
    const st = useStore.getState();
    hover.current += ((st.hoveredId === room.id ? 1 : 0) - hover.current) * (1 - Math.exp(-5 * dt));
    if (light.current) light.current.intensity = base + hover.current * 3 + (runtime.rooms[room.id]?.light ?? 0) * 14;
  });

  return (
    <group position={layout.center} rotation-y={layout.rotationY}>
      {/* painted lower walls on the far wall and the solid side wall(s) */}
      <Wainscot length={w - WALL_T} color={paintColor} position={[0, 0, -d / 2 + inner]} />
      <Wainscot length={d - WALL_T} color={paintColor} position={[closed * (w / 2 - inner), 0, 0]} rotation={-closed * (Math.PI / 2)} />
      {openSide === 0 && <Wainscot length={d - WALL_T} color={paintColor} position={[-closed * (w / 2 - inner), 0, 0]} rotation={closed * (Math.PI / 2)} />}

      <Interior w={w} d={d} accent={accent} closed={closed} hasOpenSide={openSide !== 0} compact={w < 6} />

      <pointLight ref={light} position={[0, 2.5, -0.3]} color={lightColor} intensity={5} distance={9} decay={1.5} />

      {/* clickable floor */}
      <mesh position-y={0.03} rotation-x={-Math.PI / 2} {...handlers}>
        <planeGeometry args={[w - 0.4, d - 0.4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      <Confetti id={room.id} origin={[0, 0, d / 2 - 1.0]} accent={accent} quality={quality} />
      <Dust w={w} d={d} quality={quality} />
    </group>
  );
}
