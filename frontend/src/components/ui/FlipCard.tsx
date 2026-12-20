import { useRef, useState, type FC, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

type FlipCardProps = {
  ariaLabel: string;
  front: ReactNode;
  back: ReactNode;
};

const FlipCard: FC<FlipCardProps> = ({ ariaLabel, front, back }) => {
  const [flipped, setFlipped] = useState(false);
  const reducedMotion = useReducedMotion();
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const rotateXValue = useMotionValue(0);
  const rotateYValue = useMotionValue(0);
  const rotateX = useSpring(rotateXValue, { stiffness: 240, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rotateYValue, { stiffness: 240, damping: 24, mass: 0.6 });

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion || event.pointerType === 'touch') return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));

    rotateXValue.set((0.5 - y) * 12);
    rotateYValue.set((x - 0.5) * 12);
    event.currentTarget.style.setProperty('--fc-glare-x', `${x * 100}%`);
    event.currentTarget.style.setProperty('--fc-glare-y', `${y * 100}%`);
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const start = dragStart.current;
    dragStart.current = null;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    suppressClick.current = true;
    setFlipped(deltaX < 0);
  };

  const handleClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }

    setFlipped((current) => !current);
  };

  const resetTilt = () => {
    rotateXValue.set(0);
    rotateYValue.set(0);
  };

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={flipped}
      className="group relative block min-h-[220px] w-full rounded-2xl bg-transparent p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:focus-visible:ring-dark-primary motion-reduce:transform-none"
      style={{ perspective: 1100, rotateX, rotateY }}
      whileHover={reducedMotion ? undefined : { y: -3 }}
      whileTap={reducedMotion ? undefined : { y: -1 }}
      transition={{ type: 'spring', stiffness: 170, damping: 20 }}
      onClick={handleClick}
      onPointerDown={(event) => {
        dragStart.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragStart.current = null;
        resetTilt();
      }}
      onPointerLeave={resetTilt}
    >
      <motion.div
        className="relative min-h-[220px] w-full rounded-2xl [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 20 }}
      >
        <div
          aria-hidden={flipped}
          className="absolute inset-0 min-h-[220px] overflow-hidden rounded-2xl border border-white/25 shadow-sm [backface-visibility:hidden]"
        >
          {front}
        </div>
        <div
          aria-hidden={!flipped}
          className="absolute inset-0 min-h-[220px] overflow-hidden rounded-2xl border border-white/25 shadow-sm [transform:rotateY(180deg)] [backface-visibility:hidden]"
        >
          {back}
        </div>
      </motion.div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
        style={{
          background:
            'radial-gradient(circle at var(--fc-glare-x, 50%) var(--fc-glare-y, 50%), rgba(255, 255, 255, 0.22), transparent 65%)',
        }}
      />
    </motion.button>
  );
};

export default FlipCard;
