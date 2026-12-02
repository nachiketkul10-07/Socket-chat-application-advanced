import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Paperclip, ClipboardList, Send, X, Mic, Trash2, MapPin } from 'lucide-react';
import { wsService } from './websocket';
import { User, Conversation, Message, MessageAttachment, Notification, Suggestion, ServerMessage, GroupMember, TypingIndicator, getAvatarGradient } from './types';
import { CreateGroupModal } from './components/CreateGroupModal';
import { GroupMembersModal } from './components/GroupMembersModal';
import { TopNav } from './components/TopNav';
import { FillableMessageCard } from './components/FillableMessageCard';
import { FillableMessageBuilder } from './components/FillableMessageBuilder';
import { DeleteMessageModal } from './components/DeleteMessageModal';
import { ProfileModal } from './components/ProfileModal';
import { CursorSpotlight, MagneticButton } from './components/WatermelonUI';
import { playMessageNotificationSound } from './utils/notificationSound';
import './App.css';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [username, setUsername] = useState(() => localStorage.getItem('chat_username') || '');
  const [pin, setPin] = useState(() => localStorage.getItem('chat_pin') || '');
  const [showPin, setShowPin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<Map<string, Message[]>>(new Map());
  const [messageInput, setMessageInput] = useState('');
  const [users, setUsers] = useState<Map<string, User>>(new Map());
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [activeTab, setActiveTab] = useState<'direct' | 'group' | 'public'>('public');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileConversationListOpen, setIsMobileConversationListOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);

  // Modals & Typing State
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
  const [isFillableBuilderOpen, setIsFillableBuilderOpen] = useState(false);
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
  const [typingMap, setTypingMap] = useState<Map<string, string[]>>(new Map());
  const typingTimeoutRef = useRef<any>(null);
  const typingTimersRef = useRef<Map<string, any>>(new Map());

  // Message Deletion State
  const [deleteTargetMessage, setDeleteTargetMessage] = useState<Message | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const touchTimerRef = useRef<any>(null);

  // Image & Document Attachment State (supports multiple files)
  const [pendingAttachments, setPendingAttachments] = useState<MessageAttachment[]>([]);
  const [lightboxImage, setLightboxImage] = useState<MessageAttachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Voice Message Recording State
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);
  const recordingStartRef = useRef<number>(0);
  const shouldSendVoiceRef = useRef<boolean>(false);
  const [recordingMap, setRecordingMap] = useState<Map<string, string[]>>(new Map());
  const recordingTimersRef = useRef<Map<string, any>>(new Map());

  // Location & Live Location Sharing State
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [liveShareSession, setLiveShareSession] = useState<{
    messageId: string;
    conversationId: string;
    expiresAt: number;
  } | null>(null);
  const liveShareSessionRef = useRef<{ messageId: string; conversationId: string; expiresAt: number } | null>(null);
  liveShareSessionRef.current = liveShareSession;
  const locationWatchIdRef = useRef<number | null>(null);
  const liveLocTempIdRef = useRef<string | null>(null);

  // Theme (Light/Dark), Notification Sound, & Profile Modal State
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('chat_theme') === 'light' ? 'light' : 'dark'));
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => localStorage.getItem('chat_sound') !== 'false');
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('chat_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('chat_sound', String(soundEnabled));
  }, [soundEnabled]);

  // ==========================================
  // Real-Time Stale-Closure Prevention Refs
  // ==========================================
  const activeConversationRef = useRef<string | null>(null);
  activeConversationRef.current = activeConversation;

  const currentUserRef = useRef<User | null>(null);
  currentUserRef.current = currentUser;

  const conversationsRef = useRef<Conversation[]>([]);
  conversationsRef.current = conversations;

  // Auto-authenticate saved user on page refresh or initial connect
  useEffect(() => {
    const savedUser = localStorage.getItem('chat_username');
    const savedPin = localStorage.getItem('chat_pin') || '';
    if (savedUser && !currentUser) {
      wsService.connect().then(() => {
        wsService.send({ type: 'auth', username: savedUser, pin: savedPin });
      }).catch(() => { });
    }
  }, []);

  // Stable message dispatcher: Always calls the freshest handleServerMessage
  const handleServerMessageRef = useRef<(msg: ServerMessage) => void>(() => { });

  useEffect(() => {
    const unsubMsg = wsService.onMessage((msg) => {
      handleServerMessageRef.current?.(msg);
    });
    const unsubStatus = wsService.onStatusChange((status) => {
      setIsConnected(status);
      if (status && currentUserRef.current) {
        const savedPin = localStorage.getItem('chat_pin') || '';
        wsService.send({
          type: 'auth',
          username: currentUserRef.current.username,
          pin: savedPin
        });
      }
    });
    return () => {
      unsubMsg();
      unsubStatus();
    };
  }, []);

  const handleServerMessage = (message: ServerMessage) => {
    switch (message.type) {
      case 'auth_success':
        setAuthError(null);
        setCurrentUser(message.user);
        currentUserRef.current = message.user;
        setIsConnected(true);
        if (message.user?.username) {
          localStorage.setItem('chat_username', message.user.username);
        }
        wsService.send({ type: 'fetch_conversations' });
        wsService.send({ type: 'fetch_users' });
        wsService.send({ type: 'fetch_notifications' });
        wsService.send({ type: 'fetch_suggestions' });
        break;

      case 'auth_failed': {
        const errText = message.error || message.message || 'Authentication failed. Please verify your PIN.';
        setAuthError(errText);
        localStorage.removeItem('chat_pin');
        break;
      }

      case 'conversations':
        setConversations(message.conversations || []);
        if (!activeConversationRef.current && message.conversations && message.conversations.length > 0) {
          const pub = message.conversations.find((c: Conversation) => c.id === 'public_general') || message.conversations[0];
          if (pub) {
            setActiveConversation(pub.id);
            activeConversationRef.current = pub.id;
            wsService.send({
              type: 'fetch_history',
              conversationId: pub.id,
              limit: 50
            });
          }
        }
        break;

      case 'users': {
        const userMap = new Map<string, User>();
        (message.users || []).forEach((u: User) => userMap.set(u.id, u));
        setUsers(userMap);
        break;
      }

      case 'message':
        handleIncomingMessage(message.message || message);
        break;

      case 'history':
        setMessages(prev => {
          const newMap = new Map(prev);
          newMap.set(message.conversationId, message.messages || []);
          return newMap;
        });
        break;

      case 'presence':
        if (message.user) {
          setUsers(prev => {
            const newMap = new Map(prev);
            const existing = newMap.get(message.user.id);
            newMap.set(message.user.id, { ...existing, ...message.user });
            return newMap;
          });
          setSuggestions(prev => prev.map(s => s.id === message.user.id ? { ...s, isOnline: message.user.isOnline } : s));
        }
        break;

      case 'profile_updated':
        if (message.user) {
          setCurrentUser(message.user);
          currentUserRef.current = message.user;
          setUsername(message.user.username);
          localStorage.setItem('chat_username', message.user.username);
          setProfileError(null);
          setProfileSuccess('Profile updated successfully!');
          setUsers(prev => {
            const newMap = new Map(prev);
            newMap.set(message.user.id, message.user);
            return newMap;
          });
        }
        break;

      case 'profile_update_failed':
        setProfileSuccess(null);
        setProfileError(message.error || 'Failed to update profile.');
        break;

      case 'user_updated':
        if (message.user) {
          setUsers(prev => {
            const newMap = new Map(prev);
            const existing = newMap.get(message.user.id);
            newMap.set(message.user.id, { ...existing, ...message.user });
            return newMap;
          });
          setSuggestions(prev => prev.map(s => s.id === message.user.id ? { ...s, username: message.user.username } : s));
        }
        break;

      case 'recording': {
        const convId = message.conversationId;
        const uname = message.username;
        const isRec = Boolean(message.isRecording);
        if (!convId || !uname || message.userId === currentUserRef.current?.id) break;

        setRecordingMap(prev => {
          const next = new Map(prev);
          const list = next.get(convId) || [];
          if (isRec) {
            if (!list.includes(uname)) next.set(convId, [...list, uname]);
          } else {
            next.set(convId, list.filter(u => u !== uname));
          }
          return next;
        });

        const key = `${convId}_${uname}`;
        if (recordingTimersRef.current.has(key)) {
          clearTimeout(recordingTimersRef.current.get(key));
        }
        if (isRec) {
          const timer = setTimeout(() => {
            setRecordingMap(prev => {
              const next = new Map(prev);
              const list = next.get(convId) || [];
              next.set(convId, list.filter(u => u !== uname));
              return next;
            });
          }, 120000);
          recordingTimersRef.current.set(key, timer);
        }
        break;
      }

      case 'live_location_updated': {
        const { messageId, conversationId, location } = message;
        if (!messageId || !conversationId || !location) break;
        setMessages(prev => {
          const next = new Map(prev);
          const list = next.get(conversationId) || [];
          next.set(
            conversationId,
            list.map(m => (m.id === messageId ? { ...m, location } : m))
          );
          return next;
        });
        break;
      }

      case 'typing': {
        const typingEvt = message as unknown as TypingIndicator;
        if (typingEvt.userId === currentUserRef.current?.id) break;
        const convId = typingEvt.conversationId;
        const timerKey = `${convId}_${typingEvt.username}`;

        if (typingTimersRef.current.has(timerKey)) {
          clearTimeout(typingTimersRef.current.get(timerKey));
          typingTimersRef.current.delete(timerKey);
        }

        setTypingMap(prev => {
          const newMap = new Map(prev);
          const currentTyping = newMap.get(convId) || [];
          if (typingEvt.isTyping) {
            if (!currentTyping.includes(typingEvt.username)) {
              newMap.set(convId, [...currentTyping, typingEvt.username]);
            }
          } else {
            newMap.set(convId, currentTyping.filter(name => name !== typingEvt.username));
          }
          return newMap;
        });

        if (typingEvt.isTyping) {
          const timer = setTimeout(() => {
            setTypingMap(prev => {
              const newMap = new Map(prev);
              const list = newMap.get(convId) || [];
              newMap.set(convId, list.filter(name => name !== typingEvt.username));
              return newMap;
            });
            typingTimersRef.current.delete(timerKey);
          }, 3500);
          typingTimersRef.current.set(timerKey, timer);
        }
        break;
      }

      case 'message_deleted': {
        const { messageId, conversationId, deleteMode } = message;
        setMessages(prev => {
          const newMap = new Map(prev);
          const convMsgs = newMap.get(conversationId) || [];
          if (deleteMode === 'for_me') {
            newMap.set(conversationId, convMsgs.filter(m => m.id !== messageId));
          } else {
            newMap.set(conversationId, convMsgs.map(m => {
              if (m.id === messageId) {
                return {
                  ...m,
                  text: '🚫 This message was deleted',
                  content: '🚫 This message was deleted',
                  kind: 'deleted',
                  isDeleted: true,
                  fillable: undefined
                };
              }
              return m;
            }));
          }
          return newMap;
        });

        setConversations(prev => prev.map(c => {
          if (c.id === conversationId && deleteMode === 'for_everyone') {
            return { ...c, lastMessage: '🚫 Message was deleted' };
          }
          return c;
        }));
        break;
      }

      case 'group_members':
        if (message.members) {
          setGroupMembers(message.members);
        }
        break;

      case 'notifications':
        setNotifications(message.notifications || []);
        break;

      case 'notification':
        wsService.send({ type: 'fetch_notifications' });
        wsService.send({ type: 'fetch_conversations' });
        break;

      case 'suggestions':
        setSuggestions(message.suggestions || []);
        break;

      case 'conversation_created':
      case 'group_created':
        wsService.send({ type: 'fetch_conversations' });
        if (message.conversationId && message.isInitiator !== false) {
          handleSelectConversation(message.conversationId);
          setActiveTab(message.type === 'group_created' ? 'group' : 'direct');
          setIsMobileConversationListOpen(false);
        }
        break;

      case 'member_added':
      case 'member_removed':
      case 'group_left':
        wsService.send({ type: 'fetch_conversations' });
        if (activeConversationRef.current) {
          wsService.send({ type: 'fetch_group_members', conversationId: activeConversationRef.current });
        }
        break;

      // ==========================================
      // Live Collaborative Fill-in Messages Real-Time Events
      // ==========================================
      case 'fillable_message_created':
        if (message.message) {
          handleIncomingMessage(message.message);
        }
        break;

      case 'fillable_message_updated': {
        const { messageId, conversationId, fillable, status } = message;
        setMessages(prev => {
          const newMap = new Map(prev);
          const convMsgs = newMap.get(conversationId) || [];
          const updated = convMsgs.map(m => {
            if (m.id === messageId) {
              return {
                ...m,
                fillable: fillable || (m.fillable ? { ...m.fillable, status: status || m.fillable.status } : m.fillable),
                timestamp: message.updatedAt || m.timestamp
              };
            }
            return m;
          });
          newMap.set(conversationId, updated);
          return newMap;
        });
        break;
      }

      case 'fillable_field_updated':
      case 'fillable_detail_appended': {
        const { messageId, conversationId, field } = message;
        setMessages(prev => {
          const newMap = new Map(prev);
          const convMsgs = newMap.get(conversationId) || [];
          const updated = convMsgs.map(m => {
            if (m.id === messageId && m.fillable) {
              const existingFields = m.fillable.fields || [];
              const exists = existingFields.some(f => f.fieldId === field.fieldId);
              const newFields = exists
                ? existingFields.map(f => f.fieldId === field.fieldId ? { ...f, ...field } : f)
                : [...existingFields, field];
              return {
                ...m,
                fillable: {
                  ...m.fillable,
                  fields: newFields,
                  updatedAt: Math.floor(Date.now() / 1000)
                }
              };
            }
            return m;
          });
          newMap.set(conversationId, updated);
          return newMap;
        });
        break;
      }

      case 'fillable_detail_deleted': {
        const { messageId, conversationId, fieldId } = message;
        setMessages(prev => {
          const newMap = new Map(prev);
          const convMsgs = newMap.get(conversationId) || [];
          const updated = convMsgs.map(m => {
            if (m.id === messageId && m.fillable) {
              return {
                ...m,
                fillable: {
                  ...m.fillable,
                  fields: (m.fillable.fields || []).filter(f => f.fieldId !== fieldId),
                  updatedAt: Math.floor(Date.now() / 1000)
                }
              };
            }
            return m;
          });
          newMap.set(conversationId, updated);
          return newMap;
        });
        break;
      }

      case 'fillable_message_finalized': {
        const { messageId, conversationId, fillable, finalizedBy } = message;
        setMessages(prev => {
          const newMap = new Map(prev);
          const convMsgs = newMap.get(conversationId) || [];
          const updated = convMsgs.map(m => {
            if (m.id === messageId && m.fillable) {
              return {
                ...m,
                fillable: fillable || {
                  ...m.fillable,
                  status: 'finalized' as const,
                  finalizedBy,
                  finalizedAt: Math.floor(Date.now() / 1000)
                }
              };
            }
            return m;
          });
          newMap.set(conversationId, updated);
          return newMap;
        });
        break;
      }

      case 'fillable_message_reopened': {
        const { messageId, conversationId, fillable } = message;
        setMessages(prev => {
          const newMap = new Map(prev);
          const convMsgs = newMap.get(conversationId) || [];
          const updated = convMsgs.map(m => {
            if (m.id === messageId && m.fillable) {
              return {
                ...m,
                fillable: fillable || {
                  ...m.fillable,
                  status: 'open' as const,
                  finalizedBy: null,
                  finalizedAt: null
                }
              };
            }
            return m;
          });
          newMap.set(conversationId, updated);
          return newMap;
        });
        break;
      }

      case 'fillable_message_cancelled': {
        const { messageId, conversationId } = message;
        setMessages(prev => {
          const newMap = new Map(prev);
          const convMsgs = newMap.get(conversationId) || [];
          const updated = convMsgs.map(m => {
            if (m.id === messageId && m.fillable) {
              return {
                ...m,
                fillable: {
                  ...m.fillable,
                  status: 'cancelled' as const
                }
              };
            }
            return m;
          });
          newMap.set(conversationId, updated);
          return newMap;
        });
        break;
      }

      case 'fillable_field_conflict': {
        console.warn('[LCFM] Concurrency conflict detected:', message.message);
        break;
      }

      case 'error': {
        console.error('[App] Server error:', message.message);
        const errMsg = message.error || message.message || '';
        if (errMsg.toLowerCase().includes('pin') || errMsg.toLowerCase().includes('auth')) {
          setAuthError(errMsg);
          localStorage.removeItem('chat_pin');
        }
        break;
      }
    }
  };

  handleServerMessageRef.current = handleServerMessage;

  const handleIncomingMessage = (msg: Message) => {
    const curActive = activeConversationRef.current;
    const senderId = msg.fromUserId || msg.senderId;
    if (senderId && senderId !== currentUserRef.current?.id && soundEnabledRef.current) {
      playMessageNotificationSound();
    }

    // Bind real server messageId to active live location session
    if (msg.clientTempId && liveLocTempIdRef.current === msg.clientTempId) {
      liveLocTempIdRef.current = null;
      setLiveShareSession(prev => (prev ? { ...prev, messageId: msg.id } : prev));
    }

    setMessages(prev => {
      const newMap = new Map(prev);
      const convMessages = newMap.get(msg.conversationId) || [];
      const existingIdx = convMessages.findIndex(
        m => m.id === msg.id || (msg.clientTempId && (m.clientTempId === msg.clientTempId || m.id === msg.clientTempId))
      );

      if (existingIdx >= 0) {
        const updated = [...convMessages];
        updated[existingIdx] = {
          ...updated[existingIdx],
          ...msg,
          isSending: false,
          fillable: msg.fillable || updated[existingIdx].fillable
        };
        newMap.set(msg.conversationId, updated);
      } else {
        newMap.set(msg.conversationId, [...convMessages, msg]);
      }
      return newMap;
    });

    setConversations(prev => {
      const exists = prev.some(c => c.id === msg.conversationId);
      if (!exists) {
        wsService.send({ type: 'fetch_conversations' });
        return prev;
      }
      return prev.map(conv => {
        if (conv.id === msg.conversationId) {
          const isCurrentActive = curActive === conv.id;
          const msgAtts = msg.attachments && msg.attachments.length > 0 ? msg.attachments : (msg.attachment ? [msg.attachment] : []);
          const attPreview = msgAtts.length > 1
            ? `📎 ${msgAtts.length} attachments`
            : (msgAtts.length === 1
                ? (msgAtts[0].category === 'image'
                    ? `🖼️ ${msgAtts[0].fileName}`
                    : (msgAtts[0].category === 'audio' ? '🎤 Voice message' : `📄 ${msgAtts[0].fileName}`))
                : 'New message');
          const previewText = msg.kind === 'collaborative_fillin'
            ? '📋 Live Fill-in Message'
            : (msg.text || msg.content || (msg.location ? (msg.location.isLive && !msg.location.isStopped ? '📍 Live Location' : '📍 Shared Location') : attPreview));

          return {
            ...conv,
            lastMessage: previewText,
            lastMessageTime: msg.timestamp || msg.createdAt,
            lastMessageFrom: msg.fromUserId || msg.senderId,
            unreadCount: isCurrentActive ? 0 : (conv.unreadCount || 0) + 1
          };
        }
        return conv;
      });
    });
  };

  const handleLogin = async (overrideUsername?: string, overridePin?: string) => {
    const targetUser = (overrideUsername || username).trim();
    const targetPin = (overridePin !== undefined ? overridePin : pin).trim();
    if (!targetUser) {
      setAuthError('Please enter a username.');
      return;
    }
    if (!targetPin) {
      setAuthError('Please enter your 4-6 digit Security PIN.');
      return;
    }
    if (targetPin.length < 4) {
      setAuthError('Security PIN must be at least 4 digits/characters.');
      return;
    }

    try {
      setAuthError(null);
      setUsername(targetUser);
      setPin(targetPin);
      localStorage.setItem('chat_username', targetUser);
      localStorage.setItem('chat_pin', targetPin);
      if (!wsService.isConnected()) {
        await wsService.connect();
      }
      wsService.send({
        type: 'auth',
        username: targetUser,
        pin: targetPin
      });
    } catch (err) {
      setAuthError('Failed to connect to backend server. Make sure server is running.');
    }
  };

  const handleSelectConversation = (convId: string) => {
    setActiveConversation(convId);
    activeConversationRef.current = convId;
    setIsMobileConversationListOpen(false);
    setConversations(prev => prev.map(c => c.id === convId ? { ...c, unreadCount: 0 } : c));
    wsService.send({ type: 'mark_read', conversationId: convId });

    // Always fetch latest messages from server so user always has fresh view
    wsService.send({
      type: 'fetch_history',
      conversationId: convId,
      limit: 50
    });

    // Refresh group members if group
    const targetConv = conversationsRef.current.find(c => c.id === convId);
    if (targetConv && targetConv.type === 'group') {
      wsService.send({ type: 'fetch_group_members', conversationId: convId });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageInput(e.target.value);
    const activeId = activeConversationRef.current;
    if (!activeId) return;

    wsService.send({
      type: 'typing',
      conversationId: activeId,
      isTyping: true
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      wsService.send({
        type: 'typing',
        conversationId: activeId,
        isTyping: false
      });
    }, 2000);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getDocIcon = (fileName: string, mimeType: string) => {
    const lower = fileName.toLowerCase();
    if (mimeType.includes('pdf') || lower.endsWith('.pdf')) return '📕';
    if (lower.endsWith('.doc') || lower.endsWith('.docx')) return '📘';
    if (lower.endsWith('.xls') || lower.endsWith('.xlsx') || lower.endsWith('.csv')) return '📗';
    if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) return '📙';
    if (lower.endsWith('.zip') || lower.endsWith('.rar') || lower.endsWith('.7z')) return '🗜️';
    return '📄';
  };

  const attachFiles = (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    const maxBytes = 5 * 1024 * 1024;
    const remainingSlots = 5 - pendingAttachments.length;
    if (remainingSlots <= 0) {
      alert('You can attach up to 5 files per message.');
      return;
    }

    const toProcess = fileArray.slice(0, remainingSlots);
    if (fileArray.length > remainingSlots) {
      alert(`Only the first ${remainingSlots} file(s) were added (max 5 files per message).`);
    }

    toProcess.forEach((file) => {
      if (file.size > maxBytes) {
        alert(`"${file.name}" is too large. Maximum size per file is 5 MB.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;
        const mimeType = file.type || 'application/octet-stream';
        const item: MessageAttachment = {
          fileName: file.name || 'attachment',
          mimeType,
          fileSize: file.size,
          category: mimeType.startsWith('image/') ? 'image' : 'document',
          dataUrl
        };
        setPendingAttachments(prev => (prev.length < 5 ? [...prev, item] : prev));
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      attachFiles(e.target.files);
    }
    e.target.value = '';
  };

  const handleComposerPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const file = items[i].getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      attachFiles(pastedFiles);
    }
  };

  const formatDuration = (sec?: number) => {
    const s = Math.max(0, Math.round(sec || 0));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const sendVoiceAttachment = (voiceAtt: MessageAttachment) => {
    const activeId = activeConversationRef.current;
    if (!activeId) return;

    const clientTempId = `temp_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    if (currentUserRef.current) {
      const optimisticMsg: Message = {
        id: clientTempId,
        clientTempId,
        isSending: true,
        conversationId: activeId,
        fromUserId: currentUserRef.current.id,
        senderId: currentUserRef.current.id,
        text: '',
        content: '',
        timestamp: Math.floor(Date.now() / 1000),
        createdAt: Math.floor(Date.now() / 1000),
        kind: 'audio',
        attachment: voiceAtt,
        attachments: [voiceAtt]
      };
      setMessages(prev => {
        const newMap = new Map(prev);
        const existing = newMap.get(activeId) || [];
        newMap.set(activeId, [...existing, optimisticMsg]);
        return newMap;
      });
    }

    wsService.send({
      type: 'message',
      conversationId: activeId,
      text: '',
      clientTempId,
      attachment: voiceAtt,
      attachments: [voiceAtt]
    });
  };

  const startVoiceRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Voice recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4');

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      audioChunksRef.current = [];
      shouldSendVoiceRef.current = false;
      recordingStartRef.current = Date.now();
      setRecordingSeconds(0);
      setIsRecordingVoice(true);
      const recConvId = activeConversationRef.current;
      if (recConvId) {
        wsService.send({ type: 'recording', conversationId: recConvId, isRecording: true });
      }

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        setIsRecordingVoice(false);
        if (recConvId) {
          wsService.send({ type: 'recording', conversationId: recConvId, isRecording: false });
        }

        if (!shouldSendVoiceRef.current || audioChunksRef.current.length === 0) return;

        const actualMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: actualMime });
        if (blob.size > 5 * 1024 * 1024) {
          alert('Voice message exceeds 5 MB limit.');
          return;
        }
        const durationSec = Math.max(1, Math.round((Date.now() - recordingStartRef.current) / 1000));
        const ext = actualMime.includes('mp4') ? 'm4a' : 'webm';
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          if (!dataUrl) return;
          sendVoiceAttachment({
            fileName: `voice_${Date.now()}.${ext}`,
            mimeType: actualMime,
            fileSize: blob.size,
            category: 'audio',
            dataUrl,
            durationSec
          });
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds(Math.floor((Date.now() - recordingStartRef.current) / 1000));
      }, 400);
    } catch (err) {
      alert('Microphone permission denied or unavailable.');
      setIsRecordingVoice(false);
    }
  };

  const stopAndSendVoice = () => {
    shouldSendVoiceRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const cancelVoiceRecording = () => {
    shouldSendVoiceRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      setIsRecordingVoice(false);
      if (activeConversationRef.current) {
        wsService.send({ type: 'recording', conversationId: activeConversationRef.current, isRecording: false });
      }
    }
  };

  // ==========================================
  // Location & Live Location Sharing Handlers
  // ==========================================
  const handleStopLiveLocation = (targetMsgId?: string, targetConvId?: string) => {
    if (locationWatchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(locationWatchIdRef.current);
      locationWatchIdRef.current = null;
    }
    const sess = liveShareSessionRef.current;
    const msgId = targetMsgId || sess?.messageId;
    const convId = targetConvId || sess?.conversationId;
    if (msgId && convId && !msgId.startsWith('temp_')) {
      wsService.send({
        type: 'update_live_location',
        messageId: msgId,
        conversationId: convId,
        isStopped: true
      });
    }
    setLiveShareSession(null);
  };

  const handleShareLocation = (isLive: boolean, durationMinutes = 15) => {
    const activeId = activeConversationRef.current;
    if (!activeId) return;
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        setIsLocationModalOpen(false);
        const nowSec = Math.floor(Date.now() / 1000);
        const expiresAt = isLive ? nowSec + durationMinutes * 60 : undefined;
        const locPayload = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy || 0),
          isLive,
          liveExpiresAt: expiresAt,
          isStopped: false,
          updatedAt: nowSec
        };

        const clientTempId = `temp_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
        if (currentUserRef.current) {
          const optimisticMsg: Message = {
            id: clientTempId,
            clientTempId,
            isSending: true,
            conversationId: activeId,
            fromUserId: currentUserRef.current.id,
            senderId: currentUserRef.current.id,
            text: '',
            content: '',
            timestamp: nowSec,
            createdAt: nowSec,
            kind: 'location',
            location: locPayload
          };
          setMessages(prev => {
            const next = new Map(prev);
            const list = next.get(activeId) || [];
            next.set(activeId, [...list, optimisticMsg]);
            return next;
          });
        }

        if (isLive && expiresAt) {
          handleStopLiveLocation();
          liveLocTempIdRef.current = clientTempId;
          setLiveShareSession({ messageId: clientTempId, conversationId: activeId, expiresAt });

          locationWatchIdRef.current = navigator.geolocation.watchPosition(
            (watchPos) => {
              const curSess = liveShareSessionRef.current;
              if (!curSess) return;
              if (Math.floor(Date.now() / 1000) >= curSess.expiresAt) {
                handleStopLiveLocation();
                return;
              }
              if (!curSess.messageId.startsWith('temp_')) {
                wsService.send({
                  type: 'update_live_location',
                  messageId: curSess.messageId,
                  conversationId: curSess.conversationId,
                  lat: watchPos.coords.latitude,
                  lng: watchPos.coords.longitude,
                  accuracy: Math.round(watchPos.coords.accuracy || 0)
                });
              }
            },
            () => {},
            { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
          );
        }

        wsService.send({
          type: 'message',
          conversationId: activeId,
          text: '',
          clientTempId,
          location: locPayload
        });
      },
      (err) => {
        setIsLocating(false);
        alert(`Could not get your location: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const handleSendMessage = () => {
    const activeId = activeConversationRef.current;
    const trimmedText = messageInput.trim();
    if ((!trimmedText && pendingAttachments.length === 0) || !activeId) return;

    const clientTempId = `temp_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const attachmentsToSend = [...pendingAttachments];

    // WhatsApp-style optimistic message so docs/images stay visible immediately while sending
    if (currentUserRef.current) {
      const optimisticMsg: Message = {
        id: clientTempId,
        clientTempId,
        isSending: true,
        conversationId: activeId,
        fromUserId: currentUserRef.current.id,
        senderId: currentUserRef.current.id,
        text: trimmedText,
        content: trimmedText,
        timestamp: Math.floor(Date.now() / 1000),
        createdAt: Math.floor(Date.now() / 1000),
        kind: attachmentsToSend.length > 0 ? attachmentsToSend[0].category : 'text',
        ...(attachmentsToSend.length > 0 ? { attachments: attachmentsToSend, attachment: attachmentsToSend[0] } : {})
      };

      setMessages(prev => {
        const newMap = new Map(prev);
        const existing = newMap.get(activeId) || [];
        newMap.set(activeId, [...existing, optimisticMsg]);
        return newMap;
      });
    }

    wsService.send({
      type: 'message',
      conversationId: activeId,
      text: trimmedText,
      clientTempId,
      ...(attachmentsToSend.length > 0 ? { attachments: attachmentsToSend, attachment: attachmentsToSend[0] } : {})
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    wsService.send({
      type: 'typing',
      conversationId: activeId,
      isTyping: false
    });

    setMessageInput('');
    setPendingAttachments([]);
  };

  // ==========================================
  // Message Deletion Handlers
  // ==========================================
  const handlePromptDeleteMessage = (msg: Message) => {
    setDeleteTargetMessage(msg);
    setIsDeleteModalOpen(true);
  };

  // Mobile long-press touch handlers (500ms)
  const handleTouchStart = (msg: Message) => {
    touchTimerRef.current = setTimeout(() => {
      if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate(50);
      }
      handlePromptDeleteMessage(msg);
    }, 500);
  };

  const handleTouchEndOrMove = () => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
      touchTimerRef.current = null;
    }
  };

  const handleDeleteForMe = (msg: Message) => {
    wsService.send({
      type: 'delete_message',
      messageId: msg.id,
      conversationId: msg.conversationId,
      deleteMode: 'for_me'
    });

    setMessages(prev => {
      const newMap = new Map(prev);
      const convMsgs = newMap.get(msg.conversationId) || [];
      newMap.set(msg.conversationId, convMsgs.filter(m => m.id !== msg.id));
      return newMap;
    });
  };

  const handleDeleteForEveryone = (msg: Message) => {
    wsService.send({
      type: 'delete_message',
      messageId: msg.id,
      conversationId: msg.conversationId,
      deleteMode: 'for_everyone'
    });

    setMessages(prev => {
      const newMap = new Map(prev);
      const convMsgs = newMap.get(msg.conversationId) || [];
      newMap.set(msg.conversationId, convMsgs.map(m => {
        if (m.id === msg.id) {
          return {
            ...m,
            text: '🚫 This message was deleted',
            content: '🚫 This message was deleted',
            kind: 'deleted',
            isDeleted: true,
            fillable: undefined
          };
        }
        return m;
      }));
      return newMap;
    });
  };

  const handleCreateGroup = (name: string, memberIds: string[]) => {
    wsService.send({
      type: 'create_group',
      name,
      memberIds
    });
    setIsCreateGroupOpen(false);
  };

  const handleRemoveMember = (userId: string) => {
    const activeId = activeConversationRef.current;
    if (!activeId) return;
    wsService.send({
      type: 'remove_group_member',
      conversationId: activeId,
      userId
    });
  };

  const handleLeaveGroup = () => {
    const activeId = activeConversationRef.current;
    if (!activeId) return;
    wsService.send({
      type: 'leave_group',
      conversationId: activeId
    });
    setIsMembersModalOpen(false);
    handleSelectConversation('public_general');
  };

  const handleOpenMembersModal = () => {
    const activeId = activeConversationRef.current;
    if (activeId) {
      wsService.send({
        type: 'fetch_group_members',
        conversationId: activeId
      });
      setIsMembersModalOpen(true);
    }
  };

  const handleAcceptContact = (userId: string) => {
    wsService.send({
      type: 'create_direct',
      userId
    });
  };

  const handleStartDirectChat = (userId: string) => {
    wsService.send({
      type: 'create_direct',
      userId
    });
  };

  const handleOpenFillableBuilder = () => {
    setIsFillableBuilderOpen(true);
  };

  const getConversationParticipants = (): User[] => {
    const activeId = activeConversationRef.current;
    if (!activeId) return [];
    if (activeId === 'public_general') {
      return Array.from(users.values());
    }
    const conv = conversationsRef.current.find(c => c.id === activeId);
    if (conv && conv.type === 'direct') {
      return Array.from(users.values());
    }
    return groupMembers.map(m => ({
      id: m.id,
      username: m.username,
      isOnline: m.isOnline
    }));
  };

  const formatTimestamp = (timestamp?: number) => {
    if (!timestamp) return '';
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  const getConversationName = (conv?: Conversation) => {
    if (!conv) return 'Unknown';
    if (conv.name) return conv.name;
    if (conv.type === 'public') return 'General Public Chat';
    return 'Chat';
  };

  const handleToggleActivity = () => {
    const isStackedView = window.innerWidth <= 1100;
    if (isStackedView && !isMobileConversationListOpen) {
      setIsMobileConversationListOpen(true);
      setIsRightPanelOpen(true);
      setTimeout(() => {
        const panel = document.querySelector('.right-panel');
        if (panel) {
          panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return;
    }

    setIsRightPanelOpen(prev => {
      const next = !prev;
      if (next && isStackedView) {
        setTimeout(() => {
          const panel = document.querySelector('.right-panel');
          if (panel) {
            panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 60);
      }
      return next;
    });
  };

  const filteredConversations = conversations
    .filter(conv => {
      if (searchQuery.trim()) {
        const name = getConversationName(conv).toLowerCase();
        const lastMsg = (conv.lastMessage || '').toLowerCase();
        return name.includes(searchQuery.toLowerCase()) || lastMsg.includes(searchQuery.toLowerCase());
      }
      return conv.type === activeTab;
    });

  const activeConvMessages = activeConversation ? messages.get(activeConversation) || [] : [];
  const activeConvData = conversations.find(c => c.id === activeConversation);
  const activeTypingList = activeConversation ? typingMap.get(activeConversation) || [] : [];
  const activeRecordingList = activeConversation ? recordingMap.get(activeConversation) || [] : [];

  if (!currentUser) {
    return (
      <div className={`login-container ${theme === 'light' ? 'theme-light' : ''}`} data-theme={theme}>
        <CursorSpotlight theme={theme} />
        <MagneticButton
          type="button"
          className="login-theme-toggle"
          onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </MagneticButton>
        <div className="login-glow-orb orb-1"></div>
        <div className="login-glow-orb orb-2"></div>
        <motion.div
          className="login-box"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        >
          <div className="login-brand-badge">
            <span className="brand-logo-icon">💬</span>
            <span className="brand-engine-tag">C++ Winsock Engine</span>
          </div>
          <h1>SocketChat Advanced</h1>
          <p className="login-subtitle">
            Next-gen multi-client chat with Live Collaborative Fill-in Messages (LCFM)
          </p>

          <div className="quick-login-section">
            <span className="quick-login-title">Quick 1-Click Connect:</span>
            <div className="quick-user-chips">
              {['Nachiket', 'Prathamesh', 'Amey', 'Aryan', 'Tester'].map(name => {
                const grad = getAvatarGradient(name);
                return (
                  <button
                    key={name}
                    type="button"
                    className="quick-user-chip"
                    onClick={() => {
                      setUsername(name);
                      setAuthError(null);
                      const pinInput = document.getElementById('login-pin-input');
                      if (pinInput) pinInput.focus();
                    }}
                    title={`Select ${name} and enter PIN`}
                  >
                    <span
                      className="chip-avatar"
                      style={{
                        background: grad.bg,
                        border: `1px solid ${grad.border}`
                      }}
                    >
                      {name.charAt(0)}
                    </span>
                    <span className="chip-name">{name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="login-form-divider">
            <span>profile credentials & security pin</span>
          </div>

          {authError && (
            <div className="login-error-banner">
              <span className="error-icon">⚠️</span>
              <span className="error-text">{authError}</span>
            </div>
          )}

          <div className="login-input-group">
            <div className="login-field-wrap">
              <label htmlFor="login-username-input" className="login-field-label">Username</label>
              <input
                id="login-username-input"
                type="text"
                placeholder="Username (e.g. Nachiket)..."
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setAuthError(null);
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                autoFocus
              />
            </div>

            <div className="login-field-wrap">
              <div className="login-field-header">
                <label htmlFor="login-pin-input" className="login-field-label">Security PIN</label>
                <span className="login-field-sub">4-6 digits (locks your profile)</span>
              </div>
              <div className="login-pin-input-wrap">
                <input
                  id="login-pin-input"
                  type={showPin ? 'text' : 'password'}
                  placeholder="Enter PIN (e.g. 1234)..."
                  value={pin}
                  maxLength={8}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setAuthError(null);
                  }}
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                />
                <button
                  type="button"
                  className="btn-toggle-pin"
                  onClick={() => setShowPin(!showPin)}
                  title={showPin ? 'Hide PIN' : 'Show PIN'}
                >
                  {showPin ? '👁️' : '🔒'}
                </button>
              </div>
            </div>

            <div className="login-pin-notice">
              🛡️ <strong>PIN Protected:</strong> No one can login to your profile without your secret PIN.
            </div>

            <MagneticButton className="btn-login-submit" onClick={() => handleLogin()}>
              Secure Login / Connect 🚀
            </MagneticButton>
          </div>

          <div className="login-tech-specs">
            <span className="spec-badge">⚡ TCP: 8080</span>
            <span className="spec-badge">🌐 WS: 3001</span>
            <span className="spec-badge">💾 SQLite DB</span>
            <span className="spec-badge">🔒 PIN Security</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={`app ${theme === 'light' ? 'theme-light' : ''}`} data-theme={theme}>
      <CursorSpotlight theme={theme} />
      <TopNav
        currentUser={currentUser}
        isConnected={isConnected}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isRightPanelOpen={isRightPanelOpen}
        onToggleRightPanel={handleToggleActivity}
        unreadNotificationsCount={notifications.filter(n => !n.isRead).length}
        theme={theme}
        onToggleTheme={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(prev => !prev)}
        onOpenProfile={() => {
          setProfileError(null);
          setProfileSuccess(null);
          setIsProfileOpen(true);
        }}
        onLogoClick={() => {
          handleSelectConversation('public_general');
          setIsMobileConversationListOpen(true);
        }}
        onLogout={() => {
          localStorage.removeItem('chat_username');
          localStorage.removeItem('chat_pin');
          wsService.disconnect();
          setCurrentUser(null);
          currentUserRef.current = null;
          setUsername('');
          setPin('');
          setAuthError(null);
        }}
      />

      <div className={`main-content ${!isRightPanelOpen ? 'right-panel-hidden' : ''}`}>
        <div className={`left-panel ${isMobileConversationListOpen ? 'mobile-visible' : ''}`}>
          <div className="chat-tabs">
            {(['public', 'group', 'direct'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                className={activeTab === tab ? 'active' : ''}
                onClick={() => setActiveTab(tab)}
                style={{ position: 'relative' }}
              >
                {activeTab === tab && (
                  <motion.span
                    layoutId="activeChatTabPill"
                    className="wm-tab-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>
                  {tab === 'public' ? 'Public' : tab === 'group' ? 'Groups' : 'Directs'}
                </span>
              </button>
            ))}
          </div>

          {activeTab === 'group' && (
            <div className="sidebar-action-bar">
              <button
                className="btn-create-group"
                onClick={() => setIsCreateGroupOpen(true)}
              >
                + Create New Group
              </button>
            </div>
          )}

          <div className="conversation-list">
            {filteredConversations.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">📭</span>
                <span>No conversations found</span>
              </div>
            ) : (
              filteredConversations.map(conv => {
                const convTyping = typingMap.get(conv.id) || [];
                const convName = getConversationName(conv);
                const convAvatar = getAvatarGradient(convName);

                return (
                  <div
                    key={conv.id}
                    className={`conversation-item ${activeConversation === conv.id ? 'active' : ''}`}
                    onClick={() => handleSelectConversation(conv.id)}
                  >
                    <div
                      className="conv-avatar"
                      style={{
                        background: convAvatar.bg,
                        border: `1.5px solid ${convAvatar.border}`,
                        boxShadow: `0 0 10px ${convAvatar.glow}`
                      }}
                    >
                      {convName.charAt(0).toUpperCase()}
                    </div>
                    <div className="conv-info">
                      <div className="conv-header">
                        <span className="conv-name">{convName}</span>
                        {conv.lastMessageTime && (
                          <span className="conv-time">{formatTimestamp(conv.lastMessageTime)}</span>
                        )}
                      </div>
                      <div className={`conv-preview ${convTyping.length > 0 ? 'typing-indicator-preview' : ''}`}>
                        {convTyping.length > 0
                          ? `✍️ ${convTyping.join(', ')} typing...`
                          : (conv.lastMessage || 'No messages yet')}
                      </div>
                    </div>
                    {conv.unreadCount > 0 && (
                      <div className="unread-badge">{conv.unreadCount}</div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className={`center-panel ${!isMobileConversationListOpen ? 'mobile-visible' : ''}`}>
          {activeConvData ? (
            <>
              <div className="chat-header">
                <div className="header-left">
                  <button
                    className="mobile-back-btn"
                    onClick={() => setIsMobileConversationListOpen(true)}
                    aria-label="Back to conversations"
                  >
                    ‹
                  </button>
                  {(() => {
                    const convName = getConversationName(activeConvData);
                    const headerAvatar = getAvatarGradient(convName);
                    return (
                      <div
                        className="header-avatar"
                        style={{
                          background: headerAvatar.bg,
                          border: `1.5px solid ${headerAvatar.border}`,
                          boxShadow: `0 0 10px ${headerAvatar.glow}`
                        }}
                      >
                        {convName.charAt(0).toUpperCase()}
                      </div>
                    );
                  })()}
                  <div className="header-info">
                    <h2>{getConversationName(activeConvData)}</h2>
                    {activeTypingList.length > 0 ? (
                      <span className="status typing-live-text">
                        <span className="typing-pulse-dot"></span>
                        <strong>{activeTypingList.join(', ')}</strong> {activeTypingList.length === 1 ? 'is' : 'are'} typing...
                      </span>
                    ) : (
                      <span className="status">{activeConvData.type.toUpperCase()} Channel</span>
                    )}
                  </div>
                </div>
                <div className="header-actions">
                  {activeConvData.type === 'group' && (
                    <button className="btn-members-sm" onClick={handleOpenMembersModal}>
                      👥 Group Members
                    </button>
                  )}
                </div>
              </div>

              <div className="message-thread">
                {activeConvMessages.length === 0 ? (
                  <div className="empty-state thread-empty-state">
                    <div className="thread-empty-icon">👋</div>
                    <h3>Welcome to {getConversationName(activeConvData)}</h3>
                    <p>Start chatting or use <strong>📋 Live Fill-in</strong> to collaborate together!</p>
                  </div>
                ) : (
                  activeConvMessages.map(msg => {
                    const isDeleted = Boolean(msg.isDeleted || msg.kind === 'deleted');

                    // Check if it's a Live Collaborative Fill-in Message
                    if (msg.kind === 'collaborative_fillin' || msg.fillable) {
                      return (
                        <FillableMessageCard
                          key={msg.id}
                          message={msg}
                          currentUser={currentUser}
                          users={users}
                          onPromptDelete={handlePromptDeleteMessage}
                        />
                      );
                    }

                    const isOwn = (msg.fromUserId || msg.senderId) === currentUser.id;
                    const sender = users.get(msg.fromUserId || msg.senderId || '');
                    const senderName = sender?.username || (isOwn ? currentUser.username : 'User');
                    const senderAvatar = getAvatarGradient(senderName);

                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        className={`message ${isOwn ? 'own' : 'other'} ${isDeleted ? 'message-deleted' : ''} ${msg.isSending ? 'message-sending' : ''}`}
                        onDoubleClick={() => !isDeleted && handlePromptDeleteMessage(msg)}
                        onTouchStart={() => !isDeleted && handleTouchStart(msg)}
                        onTouchEnd={handleTouchEndOrMove}
                        onTouchMove={handleTouchEndOrMove}
                        title={isDeleted ? 'Deleted message' : 'Double-tap on PC or hold on mobile to delete'}
                      >
                        {!isOwn && (
                          <div
                            className="message-avatar"
                            style={{
                              background: senderAvatar.bg,
                              border: `1.5px solid ${senderAvatar.border}`,
                              boxShadow: `0 0 8px ${senderAvatar.glow}`
                            }}
                          >
                            {senderName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="message-content">
                          {!isOwn && (
                            <div className="message-sender">{senderName}</div>
                          )}
                          <div className={`message-bubble ${isDeleted ? 'bubble-deleted' : ''}`}>
                            {!isDeleted && (
                              <button
                                type="button"
                                className="bubble-action-trigger"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePromptDeleteMessage(msg);
                                }}
                                title="Delete or manage message"
                                aria-label="Message options"
                              >
                                ⋮
                              </button>
                            )}
                            {isDeleted ? (
                              <span className="deleted-message-text">🚫 This message was deleted</span>
                            ) : (
                              <>
                                {(() => {
                                  const msgAtts = msg.attachments && msg.attachments.length > 0
                                    ? msg.attachments
                                    : (msg.attachment ? [msg.attachment] : []);
                                  if (msgAtts.length === 0) return null;
                                  const imageAtts = msgAtts.filter(a => a.category === 'image');
                                  const audioAtts = msgAtts.filter(a => a.category === 'audio');
                                  const docAtts = msgAtts.filter(a => a.category === 'document');
                                  return (
                                    <div className="message-attachments-group">
                                      {imageAtts.length > 0 && (
                                        <div className={`message-images-grid ${imageAtts.length > 1 ? 'multi' : ''}`}>
                                          {imageAtts.map((att, idx) => (
                                            <div key={`${att.fileName}_${idx}`} className="message-attachment-image-wrap">
                                              <img
                                                src={att.dataUrl}
                                                alt={att.fileName}
                                                className="message-image-preview"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setLightboxImage(att);
                                                }}
                                                title="Click to view full image"
                                              />
                                              <div className="image-caption-bar">
                                                <span className="att-file-name" title={att.fileName}>
                                                  {att.fileName}
                                                </span>
                                                <a
                                                  href={att.dataUrl}
                                                  download={att.fileName}
                                                  className="att-download-link"
                                                  onClick={(e) => e.stopPropagation()}
                                                  title="Download image"
                                                >
                                                  ⬇
                                                </a>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                      {audioAtts.map((att, idx) => (
                                        <div key={`${att.fileName}_${idx}`} className="message-voice-card" onClick={(e) => e.stopPropagation()}>
                                          <div className="voice-card-top">
                                            <span className="voice-card-badge">🎤 Voice Message</span>
                                            {att.durationSec !== undefined && (
                                              <span className="voice-card-duration">{formatDuration(att.durationSec)}</span>
                                            )}
                                          </div>
                                          <audio
                                            controls
                                            src={att.dataUrl}
                                            preload="metadata"
                                            className="voice-audio-player"
                                          />
                                        </div>
                                      ))}
                                      {docAtts.map((att, idx) => (
                                        <div key={`${att.fileName}_${idx}`} className="message-document-card" onClick={(e) => e.stopPropagation()}>
                                          <div className="doc-card-icon">
                                            {getDocIcon(att.fileName, att.mimeType)}
                                          </div>
                                          <div className="doc-card-meta">
                                            <span className="doc-card-name" title={att.fileName}>
                                              {att.fileName}
                                            </span>
                                            <span className="doc-card-size">
                                              {formatFileSize(att.fileSize)}
                                            </span>
                                          </div>
                                          <a
                                            href={att.dataUrl}
                                            download={att.fileName}
                                            className="doc-download-btn"
                                            title="Download document"
                                          >
                                            ⬇
                                          </a>
                                        </div>
                                      ))}
                                    </div>
                                  );
                                })()}
                                {(msg.text || msg.content) && (
                                  <span className="bubble-text">{msg.text || msg.content}</span>
                                )}
                                {msg.location && (
                                  <div className="message-location-card" onClick={(e) => e.stopPropagation()}>
                                    <div className="location-card-header">
                                      <span className={`location-badge ${msg.location.isLive && !msg.location.isStopped ? 'live' : ''}`}>
                                        {msg.location.isLive && !msg.location.isStopped
                                          ? '🔴 LIVE LOCATION'
                                          : (msg.location.isLive ? '📍 Live Location Ended' : '📍 Shared Location')}
                                      </span>
                                      {msg.location.accuracy !== undefined && (
                                        <span className="location-acc">±{msg.location.accuracy}m</span>
                                      )}
                                    </div>
                                    <div className="location-map-frame-wrap">
                                      <iframe
                                        title={`Map ${msg.id}`}
                                        className="location-map-iframe"
                                        src={`https://www.openstreetmap.org/export/embed.html?bbox=${msg.location.lng - 0.004}%2C${msg.location.lat - 0.003}%2C${msg.location.lng + 0.004}%2C${msg.location.lat + 0.003}&layer=mapnik&marker=${msg.location.lat}%2C${msg.location.lng}`}
                                        loading="lazy"
                                      />
                                    </div>
                                    <div className="location-card-footer">
                                      <span className="location-coords">
                                        {msg.location.lat.toFixed(5)}, {msg.location.lng.toFixed(5)}
                                      </span>
                                      <div className="location-card-actions">
                                        <a
                                          href={`https://www.google.com/maps?q=${msg.location.lat},${msg.location.lng}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="btn-open-maps"
                                        >
                                          🗺️ Open Maps
                                        </a>
                                        {isOwn && msg.location.isLive && !msg.location.isStopped && (
                                          <button
                                            type="button"
                                            className="btn-stop-live-loc"
                                            onClick={() => handleStopLiveLocation(msg.id, msg.conversationId)}
                                          >
                                            ⏹ Stop
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                          <div className="message-time">
                            <span>{formatTimestamp(msg.timestamp || msg.createdAt)}</span>
                            {isOwn && !isDeleted && (
                              msg.isSending ? (
                                <span className="sending-status-pill" title="Sending...">⏳ Sending...</span>
                              ) : (
                                <span className="read-receipt-ticks" title="Delivered">✓✓</span>
                              )
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}

                {/* Prominent Live Typing & Recording Bubbles inside Message Thread */}
                {activeTypingList.length > 0 && (
                  <div className="live-typing-bubble-row">
                    <div className="live-typing-bubble">
                      <span className="typing-bubble-author">{activeTypingList.join(', ')}</span>
                      <span className="typing-bubble-label">typing</span>
                      <span className="typing-bubble-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                      </span>
                    </div>
                  </div>
                )}
                {activeRecordingList.length > 0 && (
                  <div className="live-typing-bubble-row">
                    <div className="live-recording-bubble">
                      <span className="voice-rec-dot" />
                      <span className="recording-bubble-author">{activeRecordingList.join(', ')}</span>
                      <span className="recording-bubble-label">recording voice message...</span>
                    </div>
                  </div>
                )}
              </div>

              {(activeTypingList.length > 0 || activeRecordingList.length > 0) && (
                <div className="typing-indicator-bar">
                  {activeRecordingList.length > 0
                    ? `🎙️ ${activeRecordingList.join(', ')} ${activeRecordingList.length === 1 ? 'is' : 'are'} recording a voice message...`
                    : `✍️ ${activeTypingList.join(', ')} ${activeTypingList.length === 1 ? 'is' : 'are'} typing...`}
                </div>
              )}

              {liveShareSession && (
                <div className="live-location-active-banner">
                  <span>🔴 Sharing your Live Location in real time...</span>
                  <button
                    type="button"
                    className="btn-stop-live-banner"
                    onClick={() => handleStopLiveLocation()}
                  >
                    ⏹ Stop Sharing
                  </button>
                </div>
              )}

              {pendingAttachments.length > 0 && (
                <div className="pending-attachment-bar">
                  <div className="pending-att-list">
                    {pendingAttachments.map((att, idx) => (
                      <div key={`${att.fileName}_${idx}`} className="pending-att-chip">
                        {att.category === 'image' ? (
                          <img src={att.dataUrl} alt={att.fileName} className="pending-att-thumb" />
                        ) : (
                          <span className="pending-att-doc-icon">
                            {getDocIcon(att.fileName, att.mimeType)}
                          </span>
                        )}
                        <div className="pending-att-info">
                          <span className="pending-att-name" title={att.fileName}>{att.fileName}</span>
                          <span className="pending-att-size">{formatFileSize(att.fileSize)}</span>
                        </div>
                        <button
                          type="button"
                          className="btn-remove-pending-att"
                          onClick={() => setPendingAttachments(prev => prev.filter((_, i) => i !== idx))}
                          title="Remove attachment"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                  {pendingAttachments.length > 1 && (
                    <button
                      type="button"
                      className="btn-clear-all-att"
                      onClick={() => setPendingAttachments([])}
                      title="Remove all attachments"
                    >
                      Clear All ({pendingAttachments.length})
                    </button>
                  )}
                </div>
              )}

              <div className="message-composer">
                {isRecordingVoice ? (
                  <div className="voice-recording-bar">
                    <div className="voice-rec-left">
                      <span className="voice-rec-dot" />
                      <span className="voice-rec-label">Recording</span>
                      <span className="voice-rec-timer">{formatDuration(recordingSeconds)}</span>
                      <div className="voice-rec-waves" aria-hidden="true">
                        <span /><span /><span /><span /><span />
                      </div>
                    </div>
                    <div className="voice-rec-actions">
                      <MagneticButton
                        type="button"
                        className="btn-voice-cancel"
                        onClick={cancelVoiceRecording}
                        title="Discard voice message"
                        aria-label="Cancel voice recording"
                      >
                        <Trash2 size={16} />
                      </MagneticButton>
                      <MagneticButton
                        type="button"
                        className="btn-voice-send"
                        onClick={stopAndSendVoice}
                        title="Send voice message"
                        aria-label="Send voice message"
                      >
                        <Send size={16} />
                        <span>Send</span>
                      </MagneticButton>
                    </div>
                  </div>
                ) : (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      hidden
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.json,.md"
                      onChange={handleFileSelect}
                    />
                    <MagneticButton
                      type="button"
                      className="btn-attach-file"
                      onClick={() => fileInputRef.current?.click()}
                      title="Share Multiple Images or Documents (up to 5 files, max 5 MB each)"
                      aria-label="Attach images or documents"
                    >
                      <Paperclip size={17} strokeWidth={2.2} />
                    </MagneticButton>
                    <MagneticButton
                      type="button"
                      className="btn-voice-mic"
                      onClick={startVoiceRecording}
                      title="Record Voice Message"
                      aria-label="Record voice message"
                    >
                      <Mic size={17} strokeWidth={2.2} />
                    </MagneticButton>
                    <MagneticButton
                      type="button"
                      className="btn-share-location"
                      onClick={() => setIsLocationModalOpen(true)}
                      title="Share Current or Live Location"
                      aria-label="Share location"
                    >
                      <MapPin size={17} strokeWidth={2.2} />
                    </MagneticButton>
                    <MagneticButton
                      type="button"
                      className="btn-create-fillable"
                      onClick={handleOpenFillableBuilder}
                      title="Create Live Collaborative Fill-in Message"
                    >
                      <ClipboardList size={15} strokeWidth={2.2} />
                      <span>Live Fill-in</span>
                    </MagneticButton>
                    <input
                      type="text"
                      placeholder={pendingAttachments.length > 0 ? 'Add a caption (optional)...' : 'Type a message...'}
                      value={messageInput}
                      onChange={handleInputChange}
                      onPaste={handleComposerPaste}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    />
                    <MagneticButton className="btn-send-message" onClick={handleSendMessage}>
                      <span>Send</span>
                      <span className="btn-send-icon">
                        <Send size={15} strokeWidth={2.3} />
                      </span>
                    </MagneticButton>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="no-conversation">
              <div className="no-conversation-card">
                <div className="no-conv-icon">💬</div>
                <h2>Welcome to SocketChat Platform</h2>
                <p>Select a room or contact from the left panel to join the conversation.</p>
                <div className="quick-start-chips">
                  <button
                    type="button"
                    className="btn-quick-public"
                    onClick={() => handleSelectConversation('public_general')}
                  >
                    🌐 Open Public General Room
                  </button>
                  <button
                    type="button"
                    className="btn-quick-group"
                    onClick={() => setIsCreateGroupOpen(true)}
                  >
                    👥 Create New Group
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {isRightPanelOpen && (
          <div className={`right-panel ${isMobileConversationListOpen ? 'mobile-visible' : ''}`}>
            <div className="panel-section">
              <div className="panel-section-header">
                <h3>Notifications</h3>
                <span className="panel-badge-count">
                  {notifications.filter(n => !n.isRead).length}
                </span>
              </div>
              <div className="notification-list">
                {notifications.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon">🔔</span>
                    <span>No notifications</span>
                  </div>
                ) : (
                  notifications.map(notif => (
                    <div key={notif.id} className={`notification-item ${notif.isRead ? 'read' : 'unread'}`}>
                      <div className="notif-text">{notif.text}</div>
                      <div className="notif-time">{formatTimestamp(notif.timestamp)}</div>
                      {notif.type === 'contact_request' && (
                        <button className="add-btn" onClick={() => handleAcceptContact(notif.actorId)}>
                          Accept
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="panel-section">
              <div className="panel-section-header">
                <h3>Suggested Users</h3>
                <span className="panel-badge-count">{suggestions.length}</span>
              </div>
              <div className="suggestion-list">
                {suggestions.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon">👥</span>
                    <span>No suggestions right now</span>
                  </div>
                ) : (
                  suggestions.map(sug => {
                    const sugAvatar = getAvatarGradient(sug.username);
                    return (
                      <div key={sug.id} className="suggestion-item">
                        <div
                          className="sug-avatar"
                          style={{
                            background: sugAvatar.bg,
                            border: `1.5px solid ${sugAvatar.border}`,
                            boxShadow: `0 0 8px ${sugAvatar.glow}`
                          }}
                        >
                          {sug.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="sug-info">
                          <div className="sug-name">{sug.username}</div>
                          <div className="sug-status">
                            {sug.isOnline ? '🟢 Online' : '⚫ Offline'}
                          </div>
                        </div>
                        <button className="add-btn" onClick={() => handleStartDirectChat(sug.id)}>
                          Chat
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        availableUsers={Array.from(users.values())}
        currentUserId={currentUser.id}
        onCreateGroup={handleCreateGroup}
      />

      <GroupMembersModal
        isOpen={isMembersModalOpen}
        onClose={() => setIsMembersModalOpen(false)}
        groupName={activeConvData ? getConversationName(activeConvData) : ''}
        members={groupMembers}
        currentUserId={currentUser.id}
        isCreator={groupMembers.some(m => m.id === currentUser.id && m.isCreator)}
        onRemoveMember={handleRemoveMember}
        onLeaveGroup={handleLeaveGroup}
      />

      {activeConversation && (
        <FillableMessageBuilder
          isOpen={isFillableBuilderOpen}
          onClose={() => setIsFillableBuilderOpen(false)}
          conversationId={activeConversation}
          conversationParticipants={getConversationParticipants()}
          availableUsers={Array.from(users.values())}
          currentUserId={currentUser.id}
          onSubmit={(payload) => wsService.send(payload)}
        />
      )}

      {/* Delete Message Modal */}
      <DeleteMessageModal
        isOpen={isDeleteModalOpen}
        message={deleteTargetMessage}
        currentUser={currentUser}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDeleteTargetMessage(null);
        }}
        onDeleteForMe={handleDeleteForMe}
        onDeleteForEveryone={handleDeleteForEveryone}
      />

      {/* Profile & Settings Modal */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        currentUser={currentUser}
        errorMsg={profileError}
        successMsg={profileSuccess}
        onSaveProfile={(payload) => {
          setProfileError(null);
          setProfileSuccess(null);
          if (payload.newPin) {
            localStorage.setItem('chat_pin', payload.newPin);
          }
          wsService.send({
            type: 'update_profile',
            ...payload
          });
        }}
      />

      {/* Share Location & Live Location Modal */}
      {isLocationModalOpen && (
        <div className="modal-overlay" onClick={() => !isLocating && setIsLocationModalOpen(false)}>
          <div className="modal-content location-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>📍 Share Location</h2>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => !isLocating && setIsLocationModalOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <p className="location-modal-desc">
              Send your current GPS snapshot or stream your Live Location in real time.
            </p>
            {isLocating ? (
              <div className="location-loading-box">📡 Acquiring GPS coordinates...</div>
            ) : (
              <div className="location-options-list">
                <button
                  type="button"
                  className="location-option-btn"
                  onClick={() => handleShareLocation(false)}
                >
                  <span className="loc-opt-icon">📍</span>
                  <div className="loc-opt-text">
                    <strong>Send Current Location</strong>
                    <span>Shares your exact spot right now</span>
                  </div>
                </button>
                <button
                  type="button"
                  className="location-option-btn live"
                  onClick={() => handleShareLocation(true, 15)}
                >
                  <span className="loc-opt-icon">🔴</span>
                  <div className="loc-opt-text">
                    <strong>Share Live Location (15 mins)</strong>
                    <span>Updates automatically as you move</span>
                  </div>
                </button>
                <button
                  type="button"
                  className="location-option-btn live"
                  onClick={() => handleShareLocation(true, 60)}
                >
                  <span className="loc-opt-icon">🛰️</span>
                  <div className="loc-opt-text">
                    <strong>Share Live Location (1 hour)</strong>
                    <span>Continuous real-time GPS tracking</span>
                  </div>
                </button>
              </div>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="btn-cancel"
                disabled={isLocating}
                onClick={() => setIsLocationModalOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox Modal */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            className="image-lightbox-overlay"
            onClick={() => setLightboxImage(null)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="image-lightbox-content"
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            >
              <div className="image-lightbox-header">
                <span className="image-lightbox-title">{lightboxImage.fileName}</span>
                <div className="image-lightbox-actions">
                  <a
                    href={lightboxImage.dataUrl}
                    download={lightboxImage.fileName}
                    className="btn-lightbox-download"
                  >
                    ⬇ Download
                  </a>
                  <button
                    type="button"
                    className="btn-lightbox-close"
                    onClick={() => setLightboxImage(null)}
                    aria-label="Close preview"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
              <img src={lightboxImage.dataUrl} alt={lightboxImage.fileName} className="image-lightbox-img" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
