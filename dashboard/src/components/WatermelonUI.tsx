import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';

type CursorMode = 'default' | 'pointer' | 'text';

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

/**
 * Watermelon UI-inspired Cursor Spotlight, Spring Follower & Interactive Morphing
 * - Instant 1:1 precision center dot
 * - Smooth spring-trailing outer ring that morphs over buttons, links, and text inputs
 * - Click ripple feedback on mouse down
 * - Automatically disabled on touch devices
 */
export const CursorSpotlight: React.FC<{ theme?: 'dark' | 'light' }> = ({ theme = 'dark' }) => {
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [cursorMode, setCursorMode] = useState<CursorMode>('default');
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Instant center dot
  const dotX = useSpring(mouseX, { damping: 45, stiffness: 900, mass: 0.15 });
  const dotY = useSpring(mouseY, { damping: 45, stiffness: 900, mass: 0.15 });

  // Smooth trailing ring
  const ringX = useSpring(mouseX, { damping: 24, stiffness: 240, mass: 0.55 });
  const ringY = useSpring(mouseY, { damping: 24, stiffness: 240, mass: 0.55 });

  // Soft ambient aura
  const auraX = useSpring(mouseX, { damping: 32, stiffness: 160, mass: 0.8 });
  const auraY = useSpring(mouseY, { damping: 32, stiffness: 160, mass: 0.8 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: fine)');
    setIsFinePointer(mq.matches);

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!isVisible) setIsVisible(true);

      const target = e.target as HTMLElement | null;
      if (target) {
        if (target.closest('input, textarea, select')) {
          setCursorMode('text');
        } else if (
          target.closest(
            'button, a, [role="button"], .conversation-item, .quick-user-chip, .message-image-preview, .picker-user-row, .user-selection-item, .brand-logo'
          )
        ) {
          setCursorMode('pointer');
        } else {
          setCursorMode('default');
        }
      }
    };

    const onDown = (e: MouseEvent) => {
      setIsPressed(true);
      const id = Date.now() + Math.random();
      setRipples(prev => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setRipples(prev => prev.filter(r => r.id !== id));
      }, 450);
    };

    const onUp = () => setIsPressed(false);
    const onLeave = () => setIsVisible(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [mouseX, mouseY, isVisible]);

  if (!isFinePointer || !isVisible) return null;

  const ringScale = isPressed
    ? 0.75
    : cursorMode === 'pointer'
      ? 1.5
      : cursorMode === 'text'
        ? 0.45
        : 1;

  const ringOpacity = cursorMode === 'text' ? 0.3 : 1;

  return (
    <div className="wm-cursor-layer" aria-hidden="true">
      {/* Soft ambient aura */}
      <motion.div
        className="wm-cursor-anchor"
        style={{ x: auraX, y: auraY }}
      >
        <div className={`wm-cursor-aura ${theme === 'light' ? 'light' : 'dark'}`} />
      </motion.div>

      {/* Spring-trailing morphing ring */}
      <motion.div
        className="wm-cursor-anchor"
        style={{ x: ringX, y: ringY }}
      >
        <motion.div
          className={`wm-cursor-ring ${theme === 'light' ? 'light' : 'dark'} mode-${cursorMode}`}
          animate={{ scale: ringScale, opacity: ringOpacity }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        />
      </motion.div>

      {/* Precision center dot */}
      <motion.div
        className="wm-cursor-anchor"
        style={{ x: dotX, y: dotY }}
      >
        <motion.div
          className={`wm-cursor-dot ${theme === 'light' ? 'light' : 'dark'}`}
          animate={{
            scale: isPressed ? 1.5 : cursorMode === 'pointer' ? 0.6 : 1,
            opacity: cursorMode === 'text' ? 0 : 1
          }}
          transition={{ duration: 0.12 }}
        />
      </motion.div>

      {/* Click Ripples */}
      <AnimatePresence>
        {ripples.map(r => (
          <motion.div
            key={r.id}
            className={`wm-click-ripple ${theme === 'light' ? 'light' : 'dark'}`}
            style={{ left: r.x, top: r.y }}
            initial={{ scale: 0.2, opacity: 0.65 }}
            animate={{ scale: 2.1, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
          />
        ))}
      </AnimatePresence>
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
