import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import Lenis from 'lenis';
import Scene from './components/Scene';
import CameraRig from './components/CameraRig';
import Effects from './components/Effects';
import HudOverlay from './components/HudOverlay';
import { slides } from './data/slides';

export default function App() {
  const scrollProgress = useRef(0);
  const [scrollPercent, setScrollPercent] = useState(0);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.075,
      smoothWheel: true,
    });

    const updateProgress = () => {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const current = maxScroll > 0 ? window.scrollY / maxScroll : 0;
      const clamped = Math.min(Math.max(current, 0), 1);

      scrollProgress.current = clamped;
      setScrollPercent(Math.round(clamped * 100));

      const nextIndex = Math.min(
        slides.length - 1,
        Math.round(clamped * (slides.length - 1))
      );
      setActiveSlideIndex(nextIndex);

      if (nextIndex !== 2) {
        setSelectedProject(null);
      }
    };

    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    let rafId;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateProgress);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="scroll-track">
      <div className="canvas-stage">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [-1.8, 1.35, 6.2], fov: 42, near: 0.1, far: 100 }}
          onPointerMissed={() => setSelectedProject(null)}
        >
          <Scene
            scrollProgress={scrollProgress}
            onSelectProject={setSelectedProject}
          />
          <CameraRig scrollProgress={scrollProgress} />
          <Effects />
        </Canvas>
      </div>

      <HudOverlay
        activeSlideIndex={activeSlideIndex}
        selectedProject={selectedProject}
        onCloseProject={() => setSelectedProject(null)}
        scrollPercent={scrollPercent}
      />
    </div>
  );
} 

