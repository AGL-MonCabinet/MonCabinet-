import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

type ScrollRevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
};

export const ScrollReveal: React.FC<ScrollRevealProps> = ({ children, className, delay = 0 }) => {
  const reduceMotion = useReducedMotion();
  const canRevealOnScroll = typeof window !== 'undefined' && 'IntersectionObserver' in window && !reduceMotion;

  return (
    <motion.div
      data-scroll-reveal=""
      className={className}
      initial={canRevealOnScroll ? { opacity: 1, y: 12 } : false}
      whileInView={canRevealOnScroll ? { opacity: 1, y: 0 } : undefined}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: canRevealOnScroll ? 0.45 : 0,
        delay: canRevealOnScroll ? delay : 0,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
};
