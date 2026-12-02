import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, LogOut, MessageSquareText, Moon, Search, Sun, Volume2, VolumeX, X, Pencil } from 'lucide-react';
import { User, getAvatarGradient } from '../types';
import { MagneticButton } from './WatermelonUI';

interface TopNavProps {
  currentUser: User | null;
  isConnected: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onLogout: () => void;
  isRightPanelOpen?: boolean;
  onToggleRightPanel?: () => void;
  unreadNotificationsCount?: number;
  onLogoClick?: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onOpenProfile?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  currentUser,
  isConnected,
  searchQuery,
  onSearchChange,
  onLogout,
  isRightPanelOpen = true,
  onToggleRightPanel,
  unreadNotificationsCount = 0,
  onLogoClick,
  theme = 'dark',
  onToggleTheme,
  soundEnabled = true,
  onToggleSound,
  onOpenProfile,
}) => {
  const avatarStyle = currentUser ? getAvatarGradient(currentUser.username) : null;

  return (
    <header className="top-nav">
      <div className="nav-left">
        <motion.div
          className="brand-logo"
          onClick={onLogoClick}
          style={{ cursor: onLogoClick ? 'pointer' : 'default' }}
          title="Return to conversation list & Public General"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
        >
          <div className="brand-icon">
            <MessageSquareText size={20} strokeWidth={2.2} />
          </div>
          <div className="brand-text">
            <span className="brand-title">SocketChat</span>
            <span className="brand-badge">PRO</span>
          </div>
        </motion.div>
        <div className={`connection-badge ${isConnected ? 'connected' : 'disconnected'}`}>
          <span className={`status-dot ${isConnected ? 'dot-online' : 'dot-offline'}`}></span>
          <span className="status-label">{isConnected ? 'Engine Online' : 'Reconnecting...'}</span>
        </div>
      </div>

      <div className="nav-center">
        <div className="search-input-wrapper">
          <span className="search-icon">
            <Search size={14} strokeWidth={2.2} />
          </span>
          <input
            type="text"
            placeholder="Search messages, channels, participants..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="global-search"
          />
          <AnimatePresence>
            {searchQuery && (
              <motion.button
                type="button"
                className="search-clear-btn"
                onClick={() => onSearchChange('')}
                title="Clear search"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                whileTap={{ scale: 0.85 }}
              >
                <X size={13} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="nav-right">
        {onToggleSound && (
          <MagneticButton
            type="button"
            className={`icon-toggle-btn ${soundEnabled ? 'active' : ''}`}
            onClick={onToggleSound}
            title={soundEnabled ? 'Mute Notification Sound' : 'Enable Notification Sound'}
            aria-label="Toggle Notification Sound"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={soundEnabled ? 'sound-on' : 'sound-off'}
                initial={{ rotate: -25, opacity: 0, scale: 0.7 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 25, opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.16 }}
                style={{ display: 'inline-flex' }}
              >
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </motion.span>
            </AnimatePresence>
          </MagneticButton>
        )}

        {onToggleTheme && (
          <MagneticButton
            type="button"
            className="icon-toggle-btn"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Light/Dark Mode"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={theme}
                initial={{ rotate: -45, opacity: 0, scale: 0.7 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 45, opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.18 }}
                style={{ display: 'inline-flex' }}
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </motion.span>
            </AnimatePresence>
          </MagneticButton>
        )}

        {onToggleRightPanel && (
          <MagneticButton
            type="button"
            className={`panel-toggle-btn ${isRightPanelOpen ? 'active' : ''}`}
            onClick={onToggleRightPanel}
            title={isRightPanelOpen ? 'Hide Activity Panel' : 'Show Activity Panel'}
            aria-label="Toggle Activity Panel"
          >
            <span className="panel-toggle-icon">
              <Bell size={15} strokeWidth={2.2} />
            </span>
            <span className="panel-toggle-text">Activity</span>
            {unreadNotificationsCount > 0 && (
              <motion.span
                className="panel-toggle-badge"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
              >
                {unreadNotificationsCount}
              </motion.span>
            )}
          </MagneticButton>
        )}

        {currentUser && (
          <div className="user-profile">
            <motion.button
              type="button"
              className="user-profile-trigger"
              onClick={onOpenProfile}
              title="Open Profile & Settings"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
            >
              <div
                className="user-avatar-small"
                style={{
                  background: avatarStyle?.bg || '#4f46e5',
                  boxShadow: `0 0 10px ${avatarStyle?.glow || 'rgba(79, 70, 229, 0.4)'}`,
                  border: `1.5px solid ${avatarStyle?.border || 'rgba(255,255,255,0.2)'}`
                }}
              >
                {(currentUser.displayName || currentUser.username).charAt(0).toUpperCase()}
              </div>
              <div className="user-details-compact">
                <span className="user-name">{currentUser.displayName || currentUser.username}</span>
                <span className="user-sub">
                  <Pencil size={10} style={{ display: 'inline', marginRight: 3 }} />
                  Profile
                </span>
              </div>
            </motion.button>
            <MagneticButton className="logout-btn" onClick={onLogout} title="Switch User or Logout">
              <span className="logout-icon">
                <LogOut size={14} strokeWidth={2.2} />
              </span>
              <span className="logout-text">Logout</span>
            </MagneticButton>
          </div>
        )}
      </div>
    </header>
  );
};
