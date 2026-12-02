import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';

type CursorMode = 'default' | 'pointer' | 'text' | 'message';

interface OrbitFlash {
  id: number;
  x: number;
  y: number;
}

/**
 * Dual-Orbit Magnetic Cursor (Futuristic Tech / Watermelon UI Theme)
 * - Idle: Two thin counter-rotating dashed/segmented rings orbiting a sharp precision dot.
 * - Hovering Buttons / Chats: Outer ring snaps tight and speeds up smoothly with spring physics.
 * - Hovering Text Inputs: Fades the orbit rings into a clean vertical I-beam.
 * - Click: Both rings compress and flash outward.
 */
export const CursorSpotlight: React.FC<{ theme?: 'dark' | 'light' }> = ({ theme = 'dark' }) => {
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [cursorMode, setCursorMode] = useState<CursorMode>('default');
  const [isPressed, setIsPressed] = useState(false);
  const [flashes, setFlashes] = useState<OrbitFlash[]>([]);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Instant 1:1 precision center dot
  const dotX = useSpring(mouseX, { damping: 45, stiffness: 950, mass: 0.12 });
  const dotY = useSpring(mouseY, { damping: 45, stiffness: 950, mass: 0.12 });

  // Inner orbit ring (tight spring)
  const innerX = useSpring(mouseX, { damping: 28, stiffness: 360, mass: 0.35 });
  const innerY = useSpring(mouseY, { damping: 28, stiffness: 360, mass: 0.35 });

  // Outer orbit ring (silky trailing spring)
  const outerX = useSpring(mouseX, { damping: 22, stiffness: 220, mass: 0.6 });
  const outerY = useSpring(mouseY, { damping: 22, stiffness: 220, mass: 0.6 });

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
        } else if (target.closest('.message-bubble, .fillable-card-container')) {
          setCursorMode('message');
        } else {
          setCursorMode('default');
        }
      }
    };

    const onDown = (e: MouseEvent) => {
      setIsPressed(true);
      const id = Date.now() + Math.random();
      setFlashes(prev => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setFlashes(prev => prev.filter(f => f.id !== id));
      }, 460);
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

  const isLight = theme === 'light';
  const isInteractive = cursorMode === 'pointer' || cursorMode === 'message';
  const isText = cursorMode === 'text';

  const outerScale = isPressed ? 0.65 : isInteractive ? 0.84 : isText ? 0.4 : 1;
  const innerScale = isPressed ? 0.68 : isInteractive ? 1.18 : isText ? 0.4 : 1;
  const ringOpacity = isText ? 0 : 1;

  return (
    <div className="wm-cursor-layer" aria-hidden="true">
      {/* Ambient Aura */}
      <motion.div className="wm-cursor-anchor" style={{ x: auraX, y: auraY }}>
        <div className={`wm-cursor-aura ${isLight ? 'light' : 'dark'}`} />
      </motion.div>

      {/* Outer Orbit Ring (Counter-Clockwise SVG Segmented Arcs + Satellite Dot) */}
      <motion.div className="wm-cursor-anchor" style={{ x: outerX, y: outerY }}>
        <motion.div
          className="wm-cursor-scale-wrap"
          animate={{ scale: outerScale, opacity: ringOpacity }}
          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
        >
          <svg
            width="44"
            height="44"
            viewBox="0 0 44 44"
            className={`orbit-svg-outer ${isLight ? 'light' : 'dark'} ${isInteractive ? 'fast-spin' : ''} mode-${cursorMode}`}
          >
            <circle
              cx="22"
              cy="22"
              r="19"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="18 11"
            />
            <circle cx="22" cy="3" r="2.2" className="orbit-sat-outer" />
          </svg>
        </motion.div>
      </motion.div>

      {/* Inner Orbit Ring (Clockwise SVG Segmented Arcs + Satellite Dot) */}
      <motion.div className="wm-cursor-anchor" style={{ x: innerX, y: innerY }}>
        <motion.div
          className="wm-cursor-scale-wrap"
          animate={{ scale: innerScale, opacity: ringOpacity }}
          transition={{ type: 'spring', stiffness: 480, damping: 26 }}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            className={`orbit-svg-inner ${isLight ? 'light' : 'dark'} ${isInteractive ? 'fast-spin' : ''} mode-${cursorMode}`}
          >
            <circle
              cx="14"
              cy="14"
              r="11.5"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="10 8"
            />
            <circle cx="14" cy="2.5" r="1.8" className="orbit-sat-inner" />
          </svg>
        </motion.div>
      </motion.div>

      {/* Sharp Precision Center Dot -> Morphs into Vertical I-Beam on Text Inputs */}
      <motion.div className="wm-cursor-anchor" style={{ x: dotX, y: dotY }}>
        <motion.div
          className={`orbit-center-dot ${isLight ? 'light' : 'dark'} mode-${cursorMode}`}
          animate={{
            width: isText ? 2.5 : 6,
            height: isText ? 20 : 6,
            borderRadius: isText ? 2 : 999,
            scale: isPressed ? 1.35 : 1
          }}
          transition={{ type: 'spring', stiffness: 520, damping: 28 }}
        />
      </motion.div>

      {/* Outward Flash Rings on Click */}
      <AnimatePresence>
        {flashes.map(f => (
          <div key={f.id} className="orbit-flash-wrap" style={{ left: f.x, top: f.y }}>
            <motion.div
              className={`orbit-flash-ring ${isLight ? 'light' : 'dark'}`}
              initial={{ scale: 0.4, opacity: 0.9 }}
              animate={{ scale: 2.2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
            />
            <motion.div
              className={`orbit-flash-ring-inner ${isLight ? 'light' : 'dark'}`}
              initial={{ scale: 0.3, opacity: 0.85 }}
              animate={{ scale: 1.55, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.34, ease: 'easeOut' }}
            />
          </div>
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
