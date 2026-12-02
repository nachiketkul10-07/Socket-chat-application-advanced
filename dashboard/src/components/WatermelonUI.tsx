import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';

type CursorMode = 'default' | 'pointer' | 'text' | 'message';

interface PacketBurst {
  id: number;
  x: number;
  y: number;
}

/**
 * SocketChat Domain Cursor
 * Tailored for a Real-Time Socket Chat & Collaborative Messaging platform:
 * - Default: Precision socket-node core + mini speech-bubble frame
 * - Interactive Hover: Expands into an active signal-lock chat bubble
 * - Message Bubble Hover: Subtle collaborative-bubble aura
 * - Text Input Hover: Morphs into a sleek chat-composer caret bar
 * - Click: Emits a Socket Packet Transmission burst (expanding bubble + 4-way packet sparks)
 */
export const CursorSpotlight: React.FC<{ theme?: 'dark' | 'light' }> = ({ theme = 'dark' }) => {
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [cursorMode, setCursorMode] = useState<CursorMode>('default');
  const [isPressed, setIsPressed] = useState(false);
  const [bursts, setBursts] = useState<PacketBurst[]>([]);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Instant 1:1 socket-node core
  const dotX = useSpring(mouseX, { damping: 45, stiffness: 950, mass: 0.12 });
  const dotY = useSpring(mouseY, { damping: 45, stiffness: 950, mass: 0.12 });

  // Spring-trailing speech-bubble frame
  const bubbleX = useSpring(mouseX, { damping: 24, stiffness: 260, mass: 0.5 });
  const bubbleY = useSpring(mouseY, { damping: 24, stiffness: 260, mass: 0.5 });

  // Soft ambient signal aura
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
      setBursts(prev => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setBursts(prev => prev.filter(b => b.id !== id));
      }, 480);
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
  const bubbleScale = isPressed
    ? 0.76
    : cursorMode === 'pointer'
      ? 1.38
      : cursorMode === 'message'
        ? 1.18
        : cursorMode === 'text'
          ? 0.55
          : 1;

  return (
    <div className="wm-cursor-layer" aria-hidden="true">
      {/* Ambient Socket Signal Aura */}
      <motion.div className="wm-cursor-anchor" style={{ x: auraX, y: auraY }}>
        <div className={`wm-cursor-aura ${isLight ? 'light' : 'dark'}`} />
      </motion.div>

      {/* Spring-Trailing Chat-Bubble Cursor Frame */}
      <motion.div className="wm-cursor-anchor" style={{ x: bubbleX, y: bubbleY }}>
        <motion.div
          className={`sc-cursor-bubble ${isLight ? 'light' : 'dark'} mode-${cursorMode}`}
          animate={{
            scale: bubbleScale,
            rotate: cursorMode === 'pointer' ? -6 : 0,
            opacity: cursorMode === 'text' ? 0 : 1
          }}
          transition={{ type: 'spring', stiffness: 420, damping: 25 }}
        />
      </motion.div>

      {/* Precision Socket-Node Core (morphs into Composer Caret on text inputs) */}
      <motion.div className="wm-cursor-anchor" style={{ x: dotX, y: dotY }}>
        <motion.div
          className={`sc-cursor-core ${isLight ? 'light' : 'dark'} mode-${cursorMode}`}
          animate={{
            width: cursorMode === 'text' ? 2.5 : 7,
            height: cursorMode === 'text' ? 20 : 7,
            borderRadius: cursorMode === 'text' ? 2 : 999,
            scale: isPressed ? 1.45 : 1
          }}
          transition={{ type: 'spring', stiffness: 520, damping: 28 }}
        />
      </motion.div>

      {/* Socket Packet Transmission Bursts on Click */}
      <AnimatePresence>
        {bursts.map(b => (
          <div
            key={b.id}
            className="sc-packet-burst"
            style={{ left: b.x, top: b.y }}
          >
            <motion.div
              className={`sc-burst-bubble ${isLight ? 'light' : 'dark'}`}
              initial={{ scale: 0.35, opacity: 0.8 }}
              animate={{ scale: 2.0, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
            />
            {[
              { dx: 16, dy: -16 },
              { dx: -16, dy: -16 },
              { dx: 16, dy: 16 },
              { dx: -16, dy: 16 }
            ].map((dir, i) => (
              <motion.span
                key={i}
                className={`sc-burst-spark ${isLight ? 'light' : 'dark'}`}
                initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
                animate={{ x: dir.dx, y: dir.dy, scale: 0.2, opacity: 0 }}
                transition={{ duration: 0.38, ease: 'easeOut' }}
              />
            ))}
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
