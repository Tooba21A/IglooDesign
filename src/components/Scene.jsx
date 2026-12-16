import { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Float, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { projects } from '../data/projects';
import { slides } from '../data/slides';
import { getStepProgress } from './CameraRig';

function createSnowBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(512, 512);
  const data = img.data;

  for (let i = 0; i < data.length; i += 4) {
    const idx = i / 4;
    const x = idx % 512;
    const y = Math.floor(idx / 512);
    const grain =
      Math.sin(x * 0.27) * Math.cos(y * 0.27) * 0.35 +
      Math.sin((x + y) * 0.65) * 0.25 +
      ((((x * 73856093) ^ (y * 19349663)) & 255) / 255) * 0.4;
    const val = Math.max(0, Math.min(255, Math.floor((grain + 0.5) * 180)));
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    data[i + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

// Fine fur micro-grain bump texture for the polar bear coat
function createFurBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(256, 256);
  const data = img.data;

  for (let i = 0; i < data.length; i += 4) {
    const idx = i / 4;
    const x = idx % 256;
    const y = Math.floor(idx / 256);
    const strand =
      Math.sin(x * 1.9 + Math.sin(y * 0.35) * 2.5) * 0.45 +
      (((x * 19349663) ^ (y * 83492791)) & 255) / 255 * 0.55;
    const val = Math.max(0, Math.min(255, Math.floor((strand + 0.3) * 190)));
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    data[i + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

function ExtraStarPoints() {
  const pointsRef = useRef();

  const geo = useMemo(() => {
    const count = 2200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.94);
      const r = 24 + Math.random() * 38;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.max(1.0, r * Math.cos(phi));
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 8;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, []);

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.008;
    }
  });

  return (
    <points ref={pointsRef} geometry={geo}>
      <pointsMaterial
        color="#d1fae5"
        size={0.14}
        sizeAttenuation
        transparent
        opacity={0.92}
        depthWrite={false}
      />
    </points>
  );
}

function SnowfallSystem() {
  const snowRef = useRef();
  const count = 2400;

  const { positions, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const phs = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = Math.random() * 16;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 34;
      spd[i] = 0.75 + Math.random() * 1.15;
      phs[i] = Math.random() * Math.PI * 2;
    }

    return { positions: pos, speeds: spd, phases: phs };
  }, []);

  useFrame((state, delta) => {
    if (!snowRef.current) return;
    const posAttr = snowRef.current.geometry.attributes.position;
    const t = state.clock.elapsedTime;
    const windX = 1.35 + Math.sin(t * 0.45) * 0.55;

    for (let i = 0; i < count; i++) {
      let x = posAttr.getX(i) + windX * delta * (0.6 + speeds[i] * 0.4);
      let y = posAttr.getY(i) - speeds[i] * delta;
      let z = posAttr.getZ(i) + Math.cos(t * 0.6 + phases[i]) * 0.25 * delta;

      if (y < 0.05) {
        y = 15.5;
        x = (Math.random() - 0.5) * 34;
      }
      if (x > 17) x = -17;
      if (x < -17) x = 17;
      if (z > 17) z = -17;
      if (z < -17) z = 17;

      posAttr.setXYZ(i, x, y, z);
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={snowRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#ecfdf5"
        size={0.075}
        sizeAttenuation
        transparent
        opacity={0.78}
        depthWrite={false}
      />
    </points>
  );
}

function WindMistWisps() {
  const mistRef = useRef();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  useFrame((_, delta) => {
    if (mistRef.current) {
      mistRef.current.uniforms.uTime.value += delta;
    }
  });

  return (
    <mesh position={[0, 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[36, 36, 96, 96]} />
      <shaderMaterial
        ref={mistRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 pos = position;
            float gust = sin(pos.x * 0.35 - uTime * 1.45) * cos(pos.y * 0.28 + uTime * 0.7);
            pos.z += gust * 0.22;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vec2 centered = (vUv - 0.5) * 2.0;
            float radial = 1.0 - smoothstep(0.15, 0.98, length(centered));

            float streak1 = sin(vUv.x * 16.0 - uTime * 1.8 + vUv.y * 5.0) * 0.5 + 0.5;
            float streak2 = cos(vUv.x * 29.0 - uTime * 2.6 - vUv.y * 9.0) * 0.5 + 0.5;
            float wisp = pow(streak1 * 0.6 + streak2 * 0.4, 1.7);

            float distFromCenter = length(vUv - 0.5);
            float baseMask = smoothstep(0.08, 0.22, distFromCenter) * radial;

            vec3 nightVisionMist = mix(vec3(0.12, 0.78, 0.58), vec3(0.24, 0.88, 0.72), streak1);
            float alpha = wisp * baseMask * 0.22;
            gl_FragColor = vec4(nightVisionMist, alpha);
          }
        `}
      />
    </mesh>
  );
}

function CinematicAurora({ auroraColorRef }) {
  const curtainBackRef = useRef();
  const curtainFrontRef = useRef();

  const AURORA_HEIGHT_BACK = 6.2;
  const AURORA_HEIGHT_FRONT = 4.8;
  const AURORA_INTENSITY = 0.62;

  const uniformsBack = useMemo(
    () => ({
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(0.12, 0.96, 0.66) },
      uIntensity: { value: AURORA_INTENSITY },
    }),
    []
  );

  const uniformsFront = useMemo(
    () => ({
      uTime: { value: 1.7 },
      uTint: { value: new THREE.Color(0.12, 0.96, 0.66) },
      uIntensity: { value: AURORA_INTENSITY * 0.85 },
    }),
    []
  );

  useFrame((_, delta) => {
    if (curtainBackRef.current) {
      curtainBackRef.current.uniforms.uTime.value += delta;
      curtainBackRef.current.uniforms.uTint.value.lerp(
        auroraColorRef.current,
        1 - Math.exp(-delta * 4)
      );
    }
    if (curtainFrontRef.current) {
      curtainFrontRef.current.uniforms.uTime.value += delta;
      curtainFrontRef.current.uniforms.uTint.value.lerp(
        auroraColorRef.current,
        1 - Math.exp(-delta * 4)
      );
    }
  });

  const vertexShader = `
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 pos = position;
      float fold1 = sin(pos.x * 0.24 + uTime * 0.45) * 1.6;
      float fold2 = cos(pos.x * 0.52 - uTime * 0.32) * 0.65;
      float fold3 = sin(pos.x * 1.15 + uTime * 0.75) * 0.2;
      pos.z += fold1 + fold2 + fold3;
      pos.y += sin(pos.x * 0.18 + uTime * 0.35) * 0.35;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform vec3 uTint;
    uniform float uIntensity;
    varying vec2 vUv;
    void main() {
      float rayA = sin(vUv.x * 38.0 + uTime * 0.65) * 0.5 + 0.5;
      float rayB = sin(vUv.x * 92.0 - uTime * 1.15) * 0.5 + 0.5;
      float rayC = cos(vUv.x * 19.0 + sin(vUv.x * 8.0 + uTime * 0.4) * 2.0) * 0.5 + 0.5;
      float rays = pow(rayA * 0.45 + rayB * 0.35 + rayC * 0.2, 1.5);

      float lowerEdge = smoothstep(0.0, 0.24, vUv.y);
      float upperFade = pow(1.0 - smoothstep(0.15, 1.0, vUv.y), 1.55);
      float sideFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));

      vec3 primary = mix(vec3(0.08, 0.95, 0.62), uTint, 0.55);
      vec3 midCyan = vec3(0.18, 0.88, 0.78);
      vec3 topViolet = vec3(0.45, 0.38, 0.96);

      vec3 col = mix(primary, midCyan, smoothstep(0.12, 0.55, vUv.y));
      col = mix(col, topViolet, smoothstep(0.45, 0.95, vUv.y) * 0.75);

      float intensity = (0.28 + rays * 0.95) * lowerEdge * upperFade * sideFade * uIntensity;
      gl_FragColor = vec4(col * intensity, clamp(intensity * 0.65, 0.0, 0.68));
    }
  `;

  return (
    <group position={[0, 5.4, -22]} rotation={[0.14, 0, 0]}>
      <mesh>
        <planeGeometry args={[64, AURORA_HEIGHT_BACK, 192, 48]} />
        <shaderMaterial
          ref={curtainBackRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          uniforms={uniformsBack}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
        />
      </mesh>

      <mesh position={[0, -0.4, 3.5]} rotation={[0.04, 0, 0]}>
        <planeGeometry args={[58, AURORA_HEIGHT_FRONT, 192, 48]} />
        <shaderMaterial
          ref={curtainFrontRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          uniforms={uniformsFront}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
        />
      </mesh>
    </group>
  );
}

// Sculpted white polar bear positioned inside the igloo at scroll=0 (only face visible in tunnel),
// emerging smoothly onto the snowfield as the user scrolls down, and retreating back on scroll up.
function PolarBear({ scrollProgress, furBumpTex }) {
  const bearRootRef = useRef();
  const headRef = useRef();
  const frontLeftLegRef = useRef();
  const frontRightLegRef = useRef();
  const backLeftLegRef = useRef();
  const backRightLegRef = useRef();
  const currentEmergence = useRef(0);

  const furMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#f5f8fa',
        emissive: '#0c1f1d',
        emissiveIntensity: 0.14,
        bumpMap: furBumpTex,
        bumpScale: 0.018,
        roughness: 0.88,
        metalness: 0.01,
        sheen: 0.85,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color('#ffffff'),
      }),
    [furBumpTex]
  );

  const darkFeatureMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#090d12',
        roughness: 0.22,
        metalness: 0.1,
      }),
    []
  );

  useFrame((state, delta) => {
    if (!bearRootRef.current) return;

    // 0 = inside igloo (nose/face peeking out of tunnel at z ~ 2.48)
    // 1 = emerged outside on the snowfield (z ~ 3.55)
    const targetEmergence = THREE.MathUtils.smoothstep(
      scrollProgress.current,
      0.01,
      0.24
    );

    const prevEmergence = currentEmergence.current;
    currentEmergence.current = THREE.MathUtils.lerp(
      currentEmergence.current,
      targetEmergence,
      1 - Math.exp(-delta * 6.5)
    );

    const e = currentEmergence.current;
    const velocity = Math.abs(e - prevEmergence) / Math.max(delta, 0.001);
    const gaitAmount = Math.min(velocity * 1.6, 1.0);
    const stride = Math.sin(state.clock.elapsedTime * 9.0) * 0.28 * gaitAmount;

    // Group origin is at the bear's nose tip; at z = 2.42 the face peeks just inside the tunnel arch (z = 2.70),
    // and as e -> 1 it walks out to z = 3.72 so the full polar bear body stands on the snow.
    bearRootRef.current.position.z = THREE.MathUtils.lerp(2.42, 3.72, e);
    bearRootRef.current.position.y = Math.abs(stride) * 0.04;

    if (frontLeftLegRef.current) frontLeftLegRef.current.rotation.x = stride;
    if (backRightLegRef.current) backRightLegRef.current.rotation.x = stride;
    if (frontRightLegRef.current) frontRightLegRef.current.rotation.x = -stride;
    if (backLeftLegRef.current) backLeftLegRef.current.rotation.x = -stride;

    // Subtle curious head look + breathing motion
    if (headRef.current) {
      const t = state.clock.elapsedTime;
      headRef.current.rotation.y = Math.sin(t * 0.85) * 0.09;
      headRef.current.rotation.x =
        THREE.MathUtils.lerp(-0.04, 0.05, e) + Math.cos(t * 1.3) * 0.025;
    }
  });

  // Scale = 0.62 ensures the full body fits inside the 0.56 inner arch radius without clipping
  // while leaving the face clearly visible inside the doorway at scroll = 0.
  return (
    <group ref={bearRootRef} position={[0, 0, 2.42]} scale={0.62}>
      {/* Torso (positioned behind the head along -Z so only face shows at e = 0) */}
      <mesh
        position={[0, 0.44, -0.78]}
        scale={[0.82, 0.78, 1.32]}
        material={furMaterial}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[0.46, 32, 24]} />
      </mesh>

      {/* Shoulder hump & chest */}
      <mesh
        position={[0, 0.47, -0.45]}
        scale={[0.76, 0.74, 0.85]}
        material={furMaterial}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[0.42, 28, 22]} />
      </mesh>

      {/* Hindquarters */}
      <mesh
        position={[0, 0.45, -1.14]}
        scale={[0.78, 0.76, 0.84]}
        material={furMaterial}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[0.42, 28, 22]} />
      </mesh>

      {/* Short tail */}
      <mesh
        position={[0, 0.52, -1.48]}
        material={furMaterial}
        castShadow
      >
        <sphereGeometry args={[0.08, 14, 12]} />
      </mesh>

      {/* Neck & Articulated Head */}
      <group ref={headRef} position={[0, 0.5, -0.22]}>
        {/* Neck */}
        <mesh
          position={[0, -0.02, 0.04]}
          rotation={[0.25, 0, 0]}
          scale={[0.72, 0.72, 0.95]}
          material={furMaterial}
          castShadow
        >
          <sphereGeometry args={[0.28, 24, 18]} />
        </mesh>

        {/* Cranium */}
        <mesh
          position={[0, 0.05, 0.2]}
          scale={[0.88, 0.84, 1.05]}
          material={furMaterial}
          castShadow
        >
          <sphereGeometry args={[0.24, 28, 22]} />
        </mesh>

        {/* Tapered Muzzle */}
        <mesh
          position={[0, 0.0, 0.4]}
          scale={[0.78, 0.72, 1.15]}
          material={furMaterial}
          castShadow
        >
          <sphereGeometry args={[0.14, 22, 18]} />
        </mesh>

        {/* Black Nose */}
        <mesh
          position={[0, 0.03, 0.54]}
          scale={[1.15, 0.85, 0.85]}
          material={darkFeatureMaterial}
        >
          <sphereGeometry args={[0.042, 16, 12]} />
        </mesh>

        {/* Eyes */}
        <mesh position={[-0.1, 0.09, 0.36]} material={darkFeatureMaterial}>
          <sphereGeometry args={[0.024, 14, 12]} />
        </mesh>
        <mesh position={[0.1, 0.09, 0.36]} material={darkFeatureMaterial}>
          <sphereGeometry args={[0.024, 14, 12]} />
        </mesh>

        {/* Rounded Ears */}
        <mesh
          position={[-0.16, 0.21, 0.14]}
          scale={[0.85, 0.85, 0.55]}
          material={furMaterial}
          castShadow
        >
          <sphereGeometry args={[0.065, 16, 12]} />
        </mesh>
        <mesh
          position={[0.16, 0.21, 0.14]}
          scale={[0.85, 0.85, 0.55]}
          material={furMaterial}
          castShadow
        >
          <sphereGeometry args={[0.065, 16, 12]} />
        </mesh>
      </group>

      {/* Four Articulated Legs + Paws */}
      <group ref={frontLeftLegRef} position={[-0.2, 0.34, -0.44]}>
        <mesh position={[0, -0.16, 0]} material={furMaterial} castShadow>
          <capsuleGeometry args={[0.09, 0.2, 8, 16]} />
        </mesh>
        <mesh
          position={[0, -0.31, 0.04]}
          scale={[1.05, 0.55, 1.3]}
          material={furMaterial}
          castShadow
        >
          <sphereGeometry args={[0.095, 16, 12]} />
        </mesh>
      </group>

      <group ref={frontRightLegRef} position={[0.2, 0.34, -0.44]}>
        <mesh position={[0, -0.16, 0]} material={furMaterial} castShadow>
          <capsuleGeometry args={[0.09, 0.2, 8, 16]} />
        </mesh>
        <mesh
          position={[0, -0.31, 0.04]}
          scale={[1.05, 0.55, 1.3]}
          material={furMaterial}
          castShadow
        >
          <sphereGeometry args={[0.095, 16, 12]} />
        </mesh>
      </group>

      <group ref={backLeftLegRef} position={[-0.21, 0.34, -1.12]}>
        <mesh position={[0, -0.16, 0]} material={furMaterial} castShadow>
          <capsuleGeometry args={[0.095, 0.2, 8, 16]} />
        </mesh>
        <mesh
          position={[0, -0.31, 0.04]}
          scale={[1.05, 0.55, 1.3]}
          material={furMaterial}
          castShadow
        >
          <sphereGeometry args={[0.098, 16, 12]} />
        </mesh>
      </group>

      <group ref={backRightLegRef} position={[0.21, 0.34, -1.12]}>
        <mesh position={[0, -0.16, 0]} material={furMaterial} castShadow>
          <capsuleGeometry args={[0.095, 0.2, 8, 16]} />
        </mesh>
        <mesh
          position={[0, -0.31, 0.04]}
          scale={[1.05, 0.55, 1.3]}
          material={furMaterial}
          castShadow
        >
          <sphereGeometry args={[0.098, 16, 12]} />
        </mesh>
      </group>
    </group>
  );
}

function HollowConnectedIgloo({ bumpTex, furBumpTex, scrollProgress }) {
  const domeGeo = useMemo(() => {
    const radius = 2.1;
    const doorOuterR = 0.64;
    const geo = new THREE.SphereGeometry(
      radius,
      112,
      64,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.5
    );
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      if (z > 0.4) {
        const radialFromDoor = Math.hypot(x, y);
        if (radialFromDoor < doorOuterR) {
          z = 0.35;
        }
      }

      const angle = Math.atan2(z, x);
      const course = Math.sin(y * 14.0);
      const brick = Math.sin(angle * 11.0 + Math.floor(y * 5.0) * 1.6);
      const groove = course > 0.88 || brick > 0.94 ? -0.024 : 0.01;

      const len = Math.hypot(x, y, z) || 1;
      pos.setXYZ(i, x + (x / len) * groove, y, z + (z / len) * groove);
    }

    geo.computeVertexNormals();
    return geo;
  }, []);

  const tunnelArchGeo = useMemo(() => {
    const outerR = 0.72;
    const innerR = 0.56;
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerR, 0, Math.PI, false);
    shape.lineTo(-innerR, 0);
    shape.absarc(0, 0, innerR, Math.PI, 0, true);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 1.05,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 4,
      curveSegments: 40,
    });
  }, []);

  return (
    <group position={[0, 0, 0]} rotation={[0, -0.35, 0]}>
      <mesh geometry={domeGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#c4cdcb"
          bumpMap={bumpTex}
          bumpScale={0.04}
          roughness={0.64}
          metalness={0.06}
          clearcoat={0.42}
          clearcoatRoughness={0.24}
        />
      </mesh>

      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[1.65, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshBasicMaterial color="#02090c" side={THREE.BackSide} />
      </mesh>

      <mesh
        geometry={tunnelArchGeo}
        position={[0, 0, 1.65]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#c4cdcb"
          bumpMap={bumpTex}
          bumpScale={0.035}
          roughness={0.62}
          metalness={0.06}
          clearcoat={0.45}
          clearcoatRoughness={0.22}
        />
      </mesh>

      {/* Polar bear aligned with the igloo entrance axis */}
      <PolarBear scrollProgress={scrollProgress} furBumpTex={furBumpTex} />

      {/* Warm-emerald interior lantern glow illuminating the bear's face inside the doorway */}
      <pointLight
        position={[0, 1.3, 2.35]}
        intensity={1}
        distance={2.6}
        color="#ffe69d"
      />
    </group>
  );
}

function NightSnowGround({ bumpTex }) {
  const geo = useMemo(() => {
    const plane = new THREE.PlaneGeometry(68, 68, 176, 176);
    plane.rotateX(-Math.PI / 2);
    const pos = plane.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const mask = THREE.MathUtils.smoothstep(dist, 2.7, 10.5);
      const drift =
        Math.sin(x * 0.24 + 0.4) * Math.cos(z * 0.24) * 0.75 +
        Math.sin(x * 0.62 - z * 0.45) * 0.2 +
        Math.cos(x * 1.35 + z * 1.15) * 0.06;
      pos.setY(i, drift * mask);
    }

    plane.computeVertexNormals();
    return plane;
  }, []);

  return (
    <mesh geometry={geo} receiveShadow position={[0, 0, 0]}>
      <meshStandardMaterial
        color="#000000"
        bumpMap={bumpTex}
        bumpScale={0.055}
        roughness={0.84}
        metalness={0.08}
      />
    </mesh>
  );
}

export default function Scene({
  scrollProgress,
  activeSlideIndex,
  onSelectProject,
}) {
  const { scene } = useThree();
  const bumpTex = useMemo(() => createSnowBumpTexture(), []);
  const furBumpTex = useMemo(() => createFurBumpTexture(), []);
  const bgTarget = useMemo(() => new THREE.Color(), []);
  const fogTarget = useMemo(() => new THREE.Color(), []);
  const auroraColorRef = useRef(new THREE.Color(...slides[0].auroraTint));
  const slide02MeshRef = useRef();
  const slide04MeshRef = useRef();

  useFrame((_, delta) => {
    const { fromIndex, toIndex, t } = getStepProgress(scrollProgress.current);
    const a = slides[fromIndex];
    const b = slides[toIndex];

    bgTarget.set(a.bgColor).lerp(new THREE.Color(b.bgColor), t);
    fogTarget.set(a.fogColor).lerp(new THREE.Color(b.fogColor), t);
    auroraColorRef.current.setRGB(
      THREE.MathUtils.lerp(a.auroraTint[0], b.auroraTint[0], t),
      THREE.MathUtils.lerp(a.auroraTint[1], b.auroraTint[1], t),
      THREE.MathUtils.lerp(a.auroraTint[2], b.auroraTint[2], t)
    );

    if (scene.background) {
      scene.background.lerp(bgTarget, 1 - Math.exp(-delta * 7));
    }
    if (scene.fog) {
      scene.fog.color.lerp(fogTarget, 1 - Math.exp(-delta * 7));
    }

    if (slide02MeshRef.current) {
      slide02MeshRef.current.rotation.y += delta * 0.25;
    }
    if (slide04MeshRef.current) {
      slide04MeshRef.current.rotation.y -= delta * 0.3;
    }
  });

  return (
    <>
      <color attach="background" args={[slides[0].bgColor]} />
      <fog attach="fog" args={[slides[0].fogColor, 13, 46]} />

      <ambientLight intensity={0.48} color="#c7e6f6" />
      <directionalLight
        position={[6, 10, 7]}
        intensity={1.55}
        color="#a2cbdd"
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight
        position={[-7, 8, -9]}
        intensity={1.05}
        color="#004b84"
      />

      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={1.75}
          color="#c5c2d1"
          position={[0, 8, -8]}
          scale={[16, 4, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.3}
          color="#e1e1e1"
          position={[6, 4, 5]}
          scale={5}
        />
      </Environment>

      <Stars
        radius={55}
        depth={35}
        count={10500}
        factor={3.6}
        saturation={0.25}
        fade
        speed={0.5}
      />
      <ExtraStarPoints />
      <CinematicAurora auroraColorRef={auroraColorRef} />
      <SnowfallSystem />
      <WindMistWisps />

      <NightSnowGround bumpTex={bumpTex} />
      <HollowConnectedIgloo
        bumpTex={bumpTex}
        furBumpTex={furBumpTex}
        scrollProgress={scrollProgress}
      />

      {activeSlideIndex === 1 && (
        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.35}>
          <mesh ref={slide02MeshRef} position={[0, 2.55, 0]}>
            <icosahedronGeometry args={[0.55, 0]} />
            <meshPhysicalMaterial
              color="#a7f3d0"
              emissive="#10b981"
              emissiveIntensity={0.85}
              roughness={0.15}
              metalness={0.2}
              clearcoat={0.8}
            />
          </mesh>
        </Float>
      )}

      {activeSlideIndex === 2 && (
        <group>
          {projects.map((project, idx) => (
            <Float
              key={project.id}
              speed={1.8 + idx * 0.25}
              rotationIntensity={0.35}
              floatIntensity={0.45}
              position={project.position}
            >
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectProject(project);
                }}
                onPointerOver={() => {
                  document.body.style.cursor = 'pointer';
                }}
                onPointerOut={() => {
                  document.body.style.cursor = 'auto';
                }}
              >
                <octahedronGeometry args={[0.34, 0]} />
                <meshPhysicalMaterial
                  color="#a7f3d0"
                  emissive="#059669"
                  emissiveIntensity={1.25}
                  roughness={0.14}
                  clearcoat={0.9}
                />
              </mesh>
            </Float>
          ))}
        </group>
      )}

      {activeSlideIndex === 3 && (
        <mesh ref={slide04MeshRef} position={[0, 2.6, 0]}>
          <octahedronGeometry args={[0.68, 0]} />
          <meshStandardMaterial
            color="#a7f3d0"
            emissive="#34d399"
            emissiveIntensity={1.15}
            wireframe
          />
        </mesh>
      )}
    </>
  );
}