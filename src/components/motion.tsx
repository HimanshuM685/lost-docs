'use client';
import { LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';

const features = () => import('./motion-features').then((r) => r.default);

/** Use `m.*` inside this, never `motion.*` (strict throws): that keeps the engine out of the first load. Follows the OS reduced-motion setting. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <LazyMotion features={features} strict><MotionConfig reducedMotion="user" transition={{ duration: 0.2, ease: 'easeOut' }}>{children}</MotionConfig></LazyMotion>;
}

/** Below-the-fold sections rise 16px into place. Moves only, never hides, so the text is readable before and without JS. */
export function Reveal({ children }: { children: React.ReactNode }) {
  return <m.div className="reveal" initial={{ y: 16 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: '0px 0px -40px' }} transition={{ duration: 0.35, ease: 'easeOut' }}>{children}</m.div>;
}
