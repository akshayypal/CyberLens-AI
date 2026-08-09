import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
let isReducedMotion = false;

export const initSmoothScroll = () => {
  // Check for reduced motion
  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  isReducedMotion = mediaQuery.matches;

  // Listen for changes
  mediaQuery.addEventListener('change', (e) => {
    isReducedMotion = e.matches;
  });

  if (isReducedMotion) {
    return null;
  }

  lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000);
  });

  gsap.ticker.lagSmoothing(0);

  return lenis;
};

export const destroySmoothScroll = () => {
  if (lenis) {
    lenis.destroy();
    lenis = null;
    gsap.ticker.remove((time) => {
      lenis?.raf(time * 1000);
    });
  }
};

export const getReducedMotion = () => {
  return isReducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};
