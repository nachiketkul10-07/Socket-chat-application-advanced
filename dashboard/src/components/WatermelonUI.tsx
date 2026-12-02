import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

/**
 * Watermelon UI-inspired Cursor Spotlight & Spring Follower
 * Renders a subtle, hardware-accelerated radial glow and trailing ring on desktop pointers.
 */
export const CursorSpotlight: React.FC<{ theme?: 'dark' | 'light' }> = ({ theme = 'dark' }) => {
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const smoothX = useSpring(mouseX, { damping: 28, stiffness: 320, mass: 0.5 });
  const smoothY = useSpring(mouseY, { damping: 28, stiffness: 320, mass: 0.5 });

  const trailX = useSpring(mouseX, { damping: 22, stiffness: 180, mass: 0.8 });
  const trailY = useSpring(mouseY, { damping: 22, stiffness: 180, mass: 0.8 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: fine)');
    setIsFinePointer(mq.matches);

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!isVisible) setIsVisible(true);
    };

    const onLeave = () => setIsVisible(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [mouseX, mouseY, isVisible]);

  if (!isFinePointer || !isVisible) return null;

  return (
    <div className="wm-cursor-layer" aria-hidden="true">
      {/* Soft ambient cursor aura */}
      <motion.div
        className={`wm-cursor-aura ${theme === 'light' ? 'light' : 'dark'}`}
        style={{ x: smoothX, y: smoothY }}
      />
      {/* Crisp spring-trailing ring */}
      <motion.div
        className={`wm-cursor-ring ${theme === 'light' ? 'light' : 'dark'}`}
        style={{ x: trailX, y: trailY }}
      />
    </div>
  );
};

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  strength?: number;
}

/**
 * Watermelon UI-inspired Magnetic Spring Button
 * Tracks cursor position slightly within the button and snaps back with spring physics.
 */
export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  strength = 0.22,
  onClick,
  type = 'button',
  title,
  disabled,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 350, damping: 20, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 350, damping: 20, mass: 0.4 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const offsetX = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const offsetY = (e.clientY - (rect.top + rect.height / 2)) * strength;
    x.set(offsetX);
    y.set(offsetY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x: springX, y: springY }}
      whileHover={disabled ? undefined : { scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 450, damping: 24 }}
      className={`wm-magnetic-btn ${className}`}
      {...(rest as any)}
    >
      {children}
    </motion.button>
  );
};
