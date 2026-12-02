import React from 'react';
import { User, getAvatarGradient } from '../types';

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
        <div
          className="brand-logo"
          onClick={onLogoClick}
          style={{ cursor: onLogoClick ? 'pointer' : 'default' }}
          title="Return to conversation list & Public General"
        >
          <div className="brand-icon">💬</div>
          <div className="brand-text">
            <span className="brand-title">SocketChat</span>
            <span className="brand-badge">PRO</span>
          </div>
        </div>
        <div className={`connection-badge ${isConnected ? 'connected' : 'disconnected'}`}>
          <span className={`status-dot ${isConnected ? 'dot-online' : 'dot-offline'}`}></span>
          <span className="status-label">{isConnected ? 'Engine Online' : 'Reconnecting...'}</span>
        </div>
      </div>

      <div className="nav-center">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search messages, channels, participants..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="global-search"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => onSearchChange('')}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="nav-right">
        {onToggleSound && (
          <button
            type="button"
            className={`icon-toggle-btn ${soundEnabled ? 'active' : ''}`}
            onClick={onToggleSound}
            title={soundEnabled ? 'Mute Notification Sound' : 'Enable Notification Sound'}
            aria-label="Toggle Notification Sound"
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>
        )}

        {onToggleTheme && (
          <button
            type="button"
            className="icon-toggle-btn"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Light/Dark Mode"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        )}

        {onToggleRightPanel && (
          <button
            type="button"
            className={`panel-toggle-btn ${isRightPanelOpen ? 'active' : ''}`}
            onClick={onToggleRightPanel}
            title={isRightPanelOpen ? 'Hide Activity Panel' : 'Show Activity Panel'}
            aria-label="Toggle Activity Panel"
          >
            <span className="panel-toggle-icon">🔔</span>
            <span className="panel-toggle-text">Activity</span>
            {unreadNotificationsCount > 0 && (
              <span className="panel-toggle-badge">{unreadNotificationsCount}</span>
            )}
          </button>
        )}

        {currentUser && (
          <div className="user-profile">
            <button
              type="button"
              className="user-profile-trigger"
              onClick={onOpenProfile}
              title="Open Profile & Settings"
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
                <span className="user-sub">✏️ Profile</span>
              </div>
            </button>
            <button className="logout-btn" onClick={onLogout} title="Switch User or Logout">
              <span className="logout-icon">🚪</span>
              <span className="logout-text">Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
