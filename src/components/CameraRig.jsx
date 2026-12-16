import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { slides } from '../data/slides';

// Maps continuous scroll [0..1] into distinct slide bands where each animation settles cleanly
export function getStepProgress(rawProgress) {
  const clamped = THREE.MathUtils.clamp(rawProgress, 0, 0.999999);
  const count = slides.length;
  const scaled = clamped * count;
  const currentIndex = Math.min(count - 1, Math.floor(scaled));
  const localT = scaled - currentIndex;

  // First 72% of the scroll band animates smoothly into the next slide; last 28% holds settled
  const transitionT = THREE.MathUtils.smoothstep(
    THREE.MathUtils.clamp(localT / 0.72, 0, 1),
    0,
    1
  );

  const nextIndex =
    localT > 0.72 ? Math.min(count - 1, currentIndex + 1) : currentIndex;

  return {
    fromIndex: currentIndex,
    toIndex: nextIndex,
    t: transitionT,
    activeSlideIndex: localT > 0.72 ? nextIndex : currentIndex,
  };
}

export default function CameraRig({ scrollProgress }) {
  const { camera, pointer } = useThree();
  const desiredPos = useRef(new THREE.Vector3(...slides[0].cameraPos));
  const desiredTarget = useRef(new THREE.Vector3(...slides[0].cameraTarget));
  const currentTarget = useRef(new THREE.Vector3(...slides[0].cameraTarget));

  useFrame((_, delta) => {
    const { fromIndex, toIndex, t } = getStepProgress(scrollProgress.current);
    const a = slides[fromIndex];
    const b = slides[toIndex];

    desiredPos.current.set(
      THREE.MathUtils.lerp(a.cameraPos[0], b.cameraPos[0], t) + pointer.x * 0.3,
      THREE.MathUtils.lerp(a.cameraPos[1], b.cameraPos[1], t) + pointer.y * 0.18,
      THREE.MathUtils.lerp(a.cameraPos[2], b.cameraPos[2], t)
    );

    desiredTarget.current.set(
      THREE.MathUtils.lerp(a.cameraTarget[0], b.cameraTarget[0], t),
      THREE.MathUtils.lerp(a.cameraTarget[1], b.cameraTarget[1], t),
      THREE.MathUtils.lerp(a.cameraTarget[2], b.cameraTarget[2], t)
    );

    const smooth = 1 - Math.exp(-delta * 6.5);
    camera.position.lerp(desiredPos.current, smooth);
    currentTarget.current.lerp(desiredTarget.current, smooth);
    camera.lookAt(currentTarget.current);
  });

  return null;
}