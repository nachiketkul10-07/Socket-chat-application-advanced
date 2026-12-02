import React, { useState, useEffect } from 'react';
import { User, getAvatarGradient } from '../types';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  errorMsg: string | null;
  successMsg: string | null;
  onSaveProfile: (payload: {
    username: string;
    displayName: string;
    bio: string;
    email: string;
    currentPin?: string;
    newPin?: string;
  }) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  errorMsg,
  successMsg,
  onSaveProfile
}) => {
  const [username, setUsername] = useState(currentUser.username);
  const [displayName, setDisplayName] = useState(currentUser.displayName || '');
  const [bio, setBio] = useState(currentUser.bio || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [showPins, setShowPins] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUsername(currentUser.username);
      setDisplayName(currentUser.displayName || '');
      setBio(currentUser.bio || '');
      setEmail(currentUser.email || '');
      setCurrentPin('');
      setNewPin('');
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const avatar = getAvatarGradient(username || currentUser.username);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      username: username.trim(),
      displayName: displayName.trim(),
      bio: bio.trim(),
      email: email.trim(),
      ...(newPin.trim() ? { currentPin: currentPin.trim(), newPin: newPin.trim() } : {})
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content profile-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>👤 My Profile & Settings</h2>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="profile-hero-banner">
          <div
            className="profile-hero-avatar"
            style={{
              background: avatar.bg,
              border: `2px solid ${avatar.border}`,
              boxShadow: `0 0 18px ${avatar.glow}`
            }}
          >
            {(displayName || username || currentUser.username).charAt(0).toUpperCase()}
          </div>
          <div className="profile-hero-info">
            <div className="profile-hero-name">{displayName || username || currentUser.username}</div>
            <div className="profile-hero-handle">@{username || currentUser.username}</div>
            <div className="profile-hero-status">🟢 Online • {currentUser.hasPin ? '🔒 PIN Protected' : '🔓 No PIN Set'}</div>
          </div>
        </div>

        {errorMsg && (
          <div className="login-error-banner" style={{ marginBottom: '12px' }}>
            <span className="error-icon">⚠️</span>
            <span className="error-text">{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="profile-success-banner">
            <span>✅</span>
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="profile-form">
          <div className="form-group">
            <label htmlFor="profile-username">Username <span className="required-star">*</span></label>
            <input
              id="profile-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={50}
              required
              placeholder="Unique username"
            />
          </div>

          <div className="form-group">
            <label htmlFor="profile-display-name">Full Name / Display Name</label>
            <input
              id="profile-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={80}
              placeholder="e.g. Nachiket Kulkarni"
            />
          </div>

          <div className="form-group">
            <label htmlFor="profile-bio">Bio / Status</label>
            <input
              id="profile-bio"
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={200}
              placeholder="e.g. Available, Building SocketChat..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="profile-email">Email / Contact</label>
            <input
              id="profile-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={120}
              placeholder="e.g. user@example.com"
            />
          </div>

          <div className="profile-pin-section">
            <div className="profile-pin-section-header">
              <span>🔐 Change Security PIN (Optional)</span>
              <button
                type="button"
                className="btn-toggle-pin-inline"
                onClick={() => setShowPins(!showPins)}
              >
                {showPins ? 'Hide' : 'Show'}
              </button>
            </div>

            {currentUser.hasPin && (
              <div className="form-group" style={{ marginBottom: '10px' }}>
                <label htmlFor="profile-current-pin">Current PIN</label>
                <input
                  id="profile-current-pin"
                  type={showPins ? 'text' : 'password'}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value)}
                  maxLength={8}
                  placeholder="Required to change PIN"
                />
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="profile-new-pin">New PIN (4-8 characters)</label>
              <input
                id="profile-new-pin"
                type={showPins ? 'text' : 'password'}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                maxLength={8}
                placeholder="Leave blank to keep existing PIN"
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Close
            </button>
            <button type="submit" className="btn-primary">
              💾 Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
