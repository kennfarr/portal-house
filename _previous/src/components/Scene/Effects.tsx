import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode, type BloomEffect } from 'postprocessing';
import { runtime } from './runtime';

/**
 * Restrained post-processing: bloom for emissives, a vignette, a whisper of
 * film grain and ACES tone mapping. Disabled entirely on the low tier.
 */
export function Effects({ grain }: { grain: boolean }) {
  const bloom = useRef<BloomEffect>(null);
  useFrame(() => {
    if (bloom.current) bloom.current.intensity = 0.75 + runtime.world.energy * 0.35;
  });
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom ref={bloom} mipmapBlur luminanceThreshold={0.62} luminanceSmoothing={0.25} radius={0.72} intensity={0.75} />
      <Vignette offset={0.28} darkness={0.72} blendFunction={BlendFunction.NORMAL} />
      <Noise premultiply opacity={grain ? 0.35 : 0} blendFunction={BlendFunction.SOFT_LIGHT} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
