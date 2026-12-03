from docx.shared import Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH


def add_deep_dive_sections(doc, p, h1, h2, h3, bullet, callout, code_block, add_table, C_NAVY, C_BLUE, C_DARK, C_MUTED):
    doc.add_page_break()

    # =========================================================================
    # APPENDIX / PART B: LINE-BY-LINE C++ OOP CODE WALKTHROUGH (UNITS 1 TO 6)
    # =========================================================================
    h1("Chapter 9: C++ OOP Code Walkthrough (Every Class Explained Simply)")
    p("In this chapter, we look inside backend/oop_concepts.hpp, backend/database.hpp, and backend/server_enhanced.cpp. Every C++ class is explained so that even if you have never written C++ before, you can explain it with 100% confidence!", size=11)

    h2("9.1 Custom Exception Classes (ChatAppException Family — Unit 6)")
    p("Imagine a smart smoke alarm in a kitchen. Instead of just yelling 'BEEP!', it tells you WHICH problem happened: 'Burned toast!' (1001) or 'Water spilled!' (1006). That is what our custom C++ exception classes do:")
    code_block(
        "class ChatAppException : public std::exception {\n"
        "protected:\n"
        "    std::string errorMessage;\n"
        "    int errorCode;\n"
        "public:\n"
        "    ChatAppException(const std::string& msg, int code = 1000)\n"
        "        : errorMessage(msg), errorCode(code) {}\n"
        "    virtual const char* what() const noexcept override { return errorMessage.c_str(); }\n"
        "    int getCode() const noexcept { return errorCode; }\n"
        "};"
    )
    add_table(
        ["Exception Class", "Error Code", "When Is It Thrown? (5-Year-Old Explanation)"],
        [
            ["AuthenticationException", "1001", "Thrown when a user gives a bad username or wrong Security PIN."],
            ["UnauthorizedEditException", "1002", "Thrown when someone who was NOT picked tries to edit a Specific-Participants LCFM bubble."],
            ["ConcurrencyConflictException", "1003", "Thrown when two friends try to overwrite the exact same form box at the exact same millisecond."],
            ["MembershipRevokedException", "1004", "Thrown when a kicked-out group member tries to sneakily fetch new recovery messages."],
            ["PlanExpiredException", "1005", "Thrown when a recovery plan's 60-second TTL timer runs out."],
            ["FileOperationException", "1006", "Thrown when AuditFileStore cannot open or write to a log file on disk."],
        ],
        col_widths=[2.1, 0.9, 3.6]
    )

    h2("9.2 Generic Programming: Templates (Unit 6)")
    p("A Template in C++ is like a cookie cutter! You make ONE cookie cutter, and you can press it into chocolate dough, vanilla dough, or strawberry dough.")
    bullet("toDisplayString<T>(value): ", "Converts ANY type (int, double, std::string) into a string. We also wrote a Template Specialization for bool so true prints as 'true' instead of '1'.")
    bullet("CircularBacklogBuffer<T, MaxCapacity = 100>: ", "A fixed-size ring-shaped shelf! When the 101st item arrives, it overwrites the oldest 1st item so the server's memory never overflows.")
    code_block(
        "template <typename T, size_t MaxCapacity = 100>\n"
        "class CircularBacklogBuffer {\n"
        "private:\n"
        "    std::vector<T> buffer;\n"
        "    size_t head = 0, count = 0;\n"
        "public:\n"
        "    void push(const T& item);   // Adds item and wraps around at MaxCapacity\n"
        "    size_t size() const;        // Returns current item count\n"
        "    std::vector<T> getAll() const; // Returns items in oldest-to-newest order\n"
        "};"
    )

    h2("9.3 Abstract Interfaces & Multiple Inheritance (Unit 4)")
    p("An Interface in C++ is a promise! Any class that inherits from ISerializable promises to implement serialize(). Any class inheriting from IAuditable promises to implement getAuditSummary().")
    code_block(
        "class ISerializable {\n"
        "public:\n"
        "    virtual std::string serialize() const = 0; // Pure virtual (= 0)\n"
        "    virtual ~ISerializable() = default;\n"
        "};\n\n"
        "class CollaborativeMessage : public BaseMessage, public IAuditable {\n"
        "    // Multiple Inheritance: It IS-A BaseMessage AND IS-A IAuditable!\n"
        "};"
    )

    h2("9.4 BaseMessage, TextMessage & CollaborativeMessage (Units 2, 3, 4)")
    bullet("BaseMessage: ", "Stores id, conversationId, senderId, timestamp, and seq in protected members. Maintains static int totalMessagesCreated. Overloads operator< (compare by seq) and operator<< (pretty print).")
    bullet("TextMessage: ", "Inherits from BaseMessage. Adds private textContent. Overrides getType() to return 'text' and serialize() to return JSON.")
    bullet("CollaborativeMessage: ", "Inherits from BaseMessage + IAuditable. Stores std::vector<FieldDetail> fields, status ('open'/'finalized'), and revisionCount. Implements 3 overloaded constructors (default/minimal, full parameterized, and copy).")

    h2("9.5 Native C++ Server & Database Classes (server_enhanced.cpp & database.hpp)")
    add_table(
        ["C++ Class", "File", "What It Manages (Simple Analogy)"],
        [
            ["DatabaseManager", "database.hpp / .cpp", "The Librarian: opens chat.db, runs SQLite queries safely with mutex locks, and maps rows into User/Message/Conversation structs."],
            ["ClientSession", "server_enhanced.cpp", "The Visitor Badge: holds one user's TCP SOCKET, userId, username, isAuthenticated flag, and sessionGeneration."],
            ["Logger", "server_enhanced.cpp", "The Diary Writer: prints color-coded, thread-safe timestamped logs to console and disk."],
            ["ChatServer", "server_enhanced.cpp", "The Building Manager: initializes Winsock2 (WSAStartup), binds port 8080, accepts clients in a loop, and dispatches JSON commands."],
            ["AuditFileStore", "oop_concepts.hpp", "The Filing Clerk: uses std::ofstream / std::ifstream and seekg/tellg to append and measure audit log files."],
        ],
        col_widths=[1.6, 1.7, 3.3]
    )

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 10: SQLITE MEMORY BOX (ALL 12 DATABASE TABLES EXPLAINED)
    # =========================================================================
    h1("Chapter 10: Inside Our Memory Box (SQLite chat.db Schema)")
    p("Imagine a giant spiral notebook with 12 different tabs. Every tab stores one specific kind of information so nothing ever gets mixed up!", size=11)

    add_table(
        ["Table Name", "Key Columns", "5-Year-Old Explanation"],
        [
            ["users", "id, username, pin_hash, display_name, bio, email, is_online, last_seen_at", "The Class Roster! Stores every person's name, secret salted PIN hash, profile bio, and whether their green dot is online."],
            ["conversations", "id, type, name, created_at, creator_id, membership_version", "The Room List! Lists 'General' (public), every Group, and every 1-on-1 Direct chat, plus the epoch number."],
            ["conversation_members", "conversation_id, user_id, joined_at", "The Door Guest-List! Shows which users are allowed inside each room."],
            ["messages", "id, conversation_id, from_user_id, text, timestamp, seq, kind, attachment_json", "The Message Page! Every text, image, document (stored in attachment_json), or LCFM card with its exact order number (seq)."],
            ["deleted_messages_for_me", "user_id, message_id, created_at", "Personal Trash Can! If Bob clicks 'Delete for Me', only Bob's row is added here so Alice still sees it."],
            ["sessions", "user_id, generation, created_at", "Login Ticket Counter! Tracks how many times you logged in (generation 1, 2, 3...) for safe recovery."],
            ["notifications", "id, target_user_id, type, actor_id, text, timestamp, is_read", "The Bell Drawer! Saves alerts like 'Nachiket added you to Project Group'."],
            ["recovery_cursors", "user_id, conversation_id, contiguous_seq", "Bookmark Ribbon! Remembers the last message number (seq) you safely received."],
            ["recovery_plans", "id, user_id, conversation_id, start_seq, end_seq, membership_version, state, batch_size, expires_at", "Catch-up Checklist! Helps disconnected users download missed messages in neat batches."],
            ["collaborative_messages", "message_id, conversation_id, creator_id, intro_text, template_segments, status, lock_on_completion", "Living Sticky-Note Settings! Remembers who created an LCFM card and who is allowed to edit it."],
            ["collaborative_message_fields & values", "id, message_id, label, field_type, value, last_updated_by, revision_number", "Sticky-Note Boxes & Answers! Stores each appended detail and who wrote it (for Creator-Only Privacy)."],
            ["collaborative_message_revisions", "id, message_id, field_id, editor_user_id, previous_value, new_value, created_at", "Time-Machine History! Records every edit made to a living message so the Creator can audit changes."],
        ],
        col_widths=[1.7, 2.2, 2.7]
    )

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 11: COMPLETE PROTOCOL DICTIONARY (EVERY JSON MESSAGE)
    # =========================================================================
    h1("Chapter 11: How Browser & Server Talk (Complete JSON Protocol)")
    p("Every action in SocketChat PRO is a small, readable JSON envelope sent over WebSocket and TCP. Here is the complete dictionary:", size=11)

    add_table(
        ["Message Type", "Direction", "What It Carries & Does"],
        [
            ["auth", "Client -> Server", "Carries { username, pin }. Verifies PBKDF2 PIN hash or creates new PIN-locked profile."],
            ["auth_success / auth_failed", "Server -> Client", "Returns full user object (displayName, bio, email, hasPin) OR rejects wrong PIN with error banner."],
            ["update_profile", "Client -> Server", "Sends { username, displayName, bio, email, currentPin, newPin } to update profile details."],
            ["profile_updated / user_updated", "Server -> Clients", "Confirms save to user and broadcasts updated profile live to every connected friend."],
            ["message", "Both Ways", "Carries { conversationId, text, clientTempId, attachments[] }. Stores in SQLite and broadcasts live."],
            ["typing", "Both Ways", "Carries { conversationId, isTyping }. Shows/hides the bouncing typing dots on friends' screens."],
            ["delete_message / message_deleted", "Both Ways", "Carries { messageId, conversationId, deleteMode: 'for_me' | 'for_everyone' }."],
            ["create_direct / create_group", "Client -> Server", "Creates 1-on-1 or group room and replies with isInitiator: true so creator auto-opens the chat."],
            ["create_fillable_message", "Client -> Server", "Creates an LCFM living bubble (Freeform or Structured, Everyone / Only Me / Specific Participants)."],
            ["append_fillable_detail / update_fillable_field", "Client -> Server", "Adds or updates a detail inside an LCFM bubble with optimistic revision tracking."],
            ["fillable_message_updated", "Server -> Clients", "Pushes live LCFM updates (applying Creator-Only Attribution Privacy per recipient!)."],
            ["finalize_fillable_message / reopen_fillable_message", "Client -> Server", "Locks or reopens collaborative editing on an LCFM card."],
            ["fetch_history / fetch_conversations / fetch_users", "Client -> Server", "Loads latest 50 messages, room previews, and user directory."],
            ["ping / pong", "Both Ways", "25-second heartbeat keeping WebSocket connections alive on Render cloud."],
        ],
        col_widths=[2.0, 1.35, 3.25]
    )

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 12: FRONTEND COMPONENT & UI DEEP DIVE (SIMPLE WALKTHROUGH)
    # =========================================================================
    h1("Chapter 12: Inside the Frontend UI (How Every Screen & Animation Works)")

    h2("12.1 App.tsx — State, Refs & Real-Time Sync")
    p("Why does App.tsx use React Refs (activeConversationRef, currentUserRef, soundEnabledRef) alongside useState?")
    callout(
        "5-Year-Old Explanation of Stale Closures:",
        "Imagine you have a walkie-talkie listener sitting in the corner. If you change rooms, the listener might forget which room you moved to unless you write the room name on a whiteboard everyone can read! Those Refs are our shared whiteboard so incoming WebSocket messages ALWAYS know your current room, current user, and sound setting.",
        bg="EFF6FF", border="2563EB"
    )

    h2("12.2 How Light & Dark Mode Works Smoothly")
    bullet("State & Persistence: ", "theme ('dark' | 'light') is saved in localStorage ('chat_theme') and applied to both <html data-theme={theme}> and the root .app / .login-container class (.theme-light).")
    bullet("Zero Dark Patches: ", "Both index.css (body & scrollbars) and App.css (TopNav, sidebars, chat thread, bubbles, LCFM cards, modals, and Lightbox) have dedicated Light Mode surfaces (#ffffff, #f8fafc, #eff6ff) with 0.2s CSS color transitions.")

    h2("12.3 How Multi-File Sharing & Optimistic Sending Work")
    bullet("FileReader Base64 Pipeline: ", "When you pick up to 5 images/documents (5 MB max each) or paste a screenshot (Ctrl+V), attachFiles() converts each file into a Data URL and previews it in the pending strip.")
    bullet("Instant Optimistic Bubble: ", "Clicking Send creates an immediate temporary bubble with clientTempId and '⏳ Sending...'. When the server echoes the confirmed message back, handleIncomingMessage() swaps the temporary bubble seamlessly for the saved message with '✓✓'.")

    h2("12.4 How the SocketChat Domain Cursor Works (WatermelonUI.tsx)")
    bullet("Zero-Lag GPU Motion: ", "Uses Framer Motion useMotionValue + useSpring so mouse movements NEVER trigger React re-renders — keeping typing and scrolling at 60 FPS.")
    bullet("4 Smart Cursor Modes: ", "Default (speech-bubble frame + green/blue socket node), Pointer (expands 1.38x and tilts -6° over buttons/chats), Message (emerald highlight over chat bubbles), and Text (morphs into a 2.5x20px composer caret over inputs).")
    bullet("Packet Burst on Click: ", "Every mouse click spawns an expanding speech-bubble ring and 4-way sparks representing a socket packet transmission.")

    h2("12.5 Universal Screen Responsiveness (320px to 2560px+)")
    add_table(
        ["Screen Width", "Device Type", "How Our Layout Adapts Automatically"],
        [
            ["<= 400px", "Compact Phones (320px–375px)", "Hides 'Engine Online' text (keeps pulsing dot), compacts TopNav buttons & composer so typing stays roomy."],
            ["<= 640px", "Standard Smartphones", "Icon-only Activity/Logout/Send/Fill-in buttons, 72vw image cap, touch long-press (500ms) to delete."],
            ["<= 1100px", "Tablets & Split-Screen Edge/Chrome", "Two-row TopNav with full-width search bar, stacked List (58%) + Activity (42%), and ‹ Back button inside chat."],
            ["1101px–1360px", "Laptops", "Fluid clamp(245px, 23vw, 310px) sidebars so center chat always stays spacious."],
            ["1361px–2560px+", "Desktops & Ultrawide", "Full 3-column workspace with max 780px readable bubble width."],
        ],
        col_widths=[1.35, 1.85, 3.4]
    )

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 13: TROUBLESHOOTING & QUICK COMMAND CHEAT SHEET
    # =========================================================================
    h1("Chapter 13: Troubleshooting & Quick Command Reference")

    h2("13.1 Essential Terminal Commands")
    code_block(
        "# 1. Start everything locally (TCP 8080 + Bridge 3001 + React 5173)\n"
        ".\\start.ps1          # Windows PowerShell 1-click start\n"
        "node run_all.js      # Cross-platform dev runner\n\n"
        "# 2. Stop all services cleanly\n"
        ".\\stop.ps1\n\n"
        "# 3. Build production React bundle & run production server\n"
        "npm run build\n"
        "npm start            # Opens http://localhost:3001\n\n"
        "# 4. Run Automated Test Suites\n"
        "node tests/test_pin_auth.js\n"
        "node tests/test_attachments.js\n"
        "node tests/test_profile_and_multi_attachments.js\n"
        "node tests/test_delete_and_typing.js\n"
        "node tests/test_live_multiclient_ws.js\n"
        "node tests/test_specific_participants_assignment.js\n\n"
        "# 5. Rebuild Executable Submission Zip\n"
        "python create_submission_zip.py"
    )

    h2("13.2 Common Issues & Instant Fixes")
    add_table(
        ["Problem", "Why It Happened", "Instant Fix"],
        [
            ["'Incorrect PIN' when clicking Quick Connect", "That username was already registered with a different PIN in chat.db.", "Enter the matching PIN for that profile, or type a brand-new username + new PIN."],
            ["Port 8080 or 3001 already in use", "An older server window is still running in the background.", "Run .\\stop.ps1 and then run .\\start.ps1."],
            ["Render live site takes 30s to wake up", "Render's free tier sleeps after 15 minutes of inactivity.", "Wait 20–30 seconds on first load; once awake, WebSocket pings keep it responsive."],
            ["File rejected (> 5 MB)", "Attachments are capped at 5 MB per file (up to 5 files per message) to keep SQLite & WebSockets fast.", "Compress or pick files under 5 MB each."],
        ],
        col_widths=[1.8, 2.3, 2.5]
    )


    doc.add_page_break()

    # =========================================================================
    # CHAPTER 14: COMPLETE FILE-BY-FILE FUNCTION & STATE REFERENCE
    # =========================================================================
    h1("Chapter 14: Complete File-by-File Function Reference (All 45+ Project Files)")
    p("Use this chapter as an encyclopedia: if an examiner points to ANY file in VS Code and asks 'What does this file do and what functions are inside it?', you have the exact, simple answer right here!", size=11)

    h2("14.1 C++ & Backend Source Files (backend/)")
    add_table(
        ["File Path", "5-Year-Old Purpose", "Key Functions / Classes Inside"],
        [
            ["backend/oop_concepts.hpp", "Blueprint of all 6 C++ OOP units.", "ChatAppException (+6 subclasses), toDisplayString<T>, CircularBacklogBuffer<T,N>, ISerializable, IAuditable, IRecoverable, BaseMessage, TextMessage, CollaborativeMessage, RecoveryPlan, AuditFileStore."],
            ["backend/oop_concepts.cpp", "Brings the C++ OOP blueprint to life & runs a demo.", "Implements constructors, destructors, virtual serialize(), operator overloading, AuditFileStore file seek/write, and main() test harness."],
            ["backend/database.hpp & .cpp", "C++ SQLite database librarian.", "DatabaseManager::initSchema(), createUser(), saveMessage(), getHistory(), createGroup(), addMember(), getRecoveryCursor(), updateRecoveryCursor()."],
            ["backend/server_enhanced.cpp", "C++ Winsock2 multi-threaded TCP server.", "ClientSession, Logger, ChatServer::start(), acceptLoop(), handleClient(), parseAndRoute(), broadcastToRoom()."],
            ["backend/server.cpp & server_windows.cpp", "Lightweight C++ Winsock2 TCP chat server.", "socket(), bind(), listen(), accept(), recv() loop for basic TCP text relay."],
            ["backend/client.cpp", "C++ terminal console chat client.", "connectToServer(), sendThread(), receiveThread() for CLI testing."],
            ["backend/json.hpp", "Single-header C++ JSON parser.", "nlohmann::json::parse(), dump() for reading/writing JSON lines in C++."],
            ["backend/server.js", "Active Node.js TCP + SQLite server (2,500+ lines).", "initSchema(), hashPin(), verifyPin(), handleAuth(), handleUpdateProfile(), handleSendMessage(), handleDeleteMessage(), handleFetchHistory(), handleCreateDirect(), handleCreateGroup(), LCFM handlers, Recovery handlers."],
            ["backend/lib/database.js", "Cross-platform SQLite helper for Node.js.", "openDatabase() wrapping better-sqlite3 / sqlite3 prepared statements."],
        ],
        col_widths=[1.85, 1.85, 2.9]
    )

    h2("14.2 Bridge & Root Orchestration Files")
    add_table(
        ["File Path", "5-Year-Old Purpose", "Key Functions / Logic Inside"],
        [
            ["bridge/server.js", "Translates Browser WebSockets <-> TCP 8080 + serves React dist/.", "http.createServer() static file handler + SPA fallback, WebSocket.Server 'connection', net.createConnection() to TCP_HOST:TCP_PORT, newline '\\n' buffer splitting."],
            ["run_all.js", "Starts local Backend + Bridge + Vite dev server.", "child_process.spawn() for backend (8080), bridge (3001), vite (5173), and SIGINT/SIGTERM cleanup()."],
            ["run_production.js", "Starts production Backend + Bridge on Render.", "Spawns backend/server.js + bridge/server.js using process.env.PORT (10000 on Render)."],
            ["start.ps1 & stop.ps1", "Windows 1-click PowerShell launcher & stopper.", "Port checks, background Start-Process launch, and Stop-Process cleanup."],
            ["Dockerfile & render.yaml", "Cloud container & Render deployment config.", "2-stage Node 20 build (builds dashboard/dist/, omits dev deps, runs run_production.js)."],
            ["create_submission_zip.py", "Creates clean executable submission zip.", "make_submission_zip() walking project tree, excluding node_modules/.git, packaging 120 files into socket-chat-application.zip."],
        ],
        col_widths=[1.85, 1.85, 2.9]
    )

    h2("14.3 Frontend React + TypeScript Files (dashboard/src/)")
    add_table(
        ["File Path", "5-Year-Old Purpose", "Key Functions / State / Hooks Inside"],
        [
            ["main.tsx & index.css", "App entry point & global reset + Light/Dark body.", "ReactDOM.createRoot().render(<App />), html[data-theme='light'] body & scrollbar rules."],
            ["types.ts", "TypeScript data dictionary.", "User, Conversation, Message, MessageAttachment, FillableMessagePayload, TypingIndicator, RecoveryBatch, getAvatarGradient()."],
            ["websocket.ts", "WebSocket connection & auto-reconnect manager.", "WebSocketService.connect(), send(), onMessage(), onStatusChange(), 25s ping timer, exponential backoff reconnect."],
            ["utils/notificationSound.ts", "Synthesized message chime (no MP3 needed).", "getAudioContext(), playMessageNotificationSound() (two-tone E5->A5 Web Audio sine chime)."],
            ["App.tsx", "Master UI controller (1,700+ lines).", "handleServerMessage(), handleIncomingMessage() (chime + optimistic swap), handleLogin() (PIN), attachFiles() (up to 5 files), handleSendMessage() (clientTempId + '⏳ Sending...'), handlePromptDeleteMessage(), handleToggleActivity(), Light/Dark theme state."],
            ["App.css", "Complete Dark + Light theme & responsive CSS.", "Glassmorphic Dark Mode, .theme-light palette, 320px–2560px+ media queries, LCFM card styles, attachment cards, SocketChat cursor styles."],
            ["components/TopNav.tsx", "Top navigation bar.", "Clickable logo, Engine Online badge, global Search, Sound toggle, Theme toggle, Activity toggle + badge, clickable Profile pill, Logout."],
            ["components/WatermelonUI.tsx", "Custom SocketChat cursor & spring buttons.", "CursorSpotlight (4 modes + packet burst sparks), MagneticButton (cursor-tracking spring + sheen)."],
            ["components/ProfileModal.tsx", "Profile & Security PIN editor.", "Edit username, displayName, bio, email, currentPin/newPin, live save feedback."],
            ["components/FillableMessageCard.tsx", "Living sticky-note bubble in chat.", "Renders freeform/structured fields, Creator-Only contributor names, progress bar, Finalize/Reopen/History."],
            ["components/FillableMessageBuilder.tsx", "Creator wizard for LCFM bubbles.", "Mode tabs (Freeform/Structured), Specific Participants searchable checkbox picker, deadline & lock settings."],
            ["components/FillableField.tsx", "Individual form input inside LCFM card.", "Supports text, number, date, time, select, multiselect, checkbox with optimistic revision guards."],
            ["components/AppendDetailModal.tsx", "Popup to add a new freeform detail.", "Submits append_fillable_detail with clientMutationId."],
            ["components/EditDetailModal.tsx", "Popup to edit or delete a detail.", "Submits update_fillable_field or delete_fillable_field."],
            ["components/FillableMessageHistoryModal.tsx", "Audit log modal for LCFM revisions.", "Displays revision numbers, timestamps, and editor provenance."],
            ["components/CreateGroupModal.tsx", "New group creation modal.", "Group name input + searchable user checkbox selector."],
            ["components/GroupMembersModal.tsx", "Group roster & management modal.", "Lists members, Creator badge, Remove member, Leave group."],
            ["components/DeleteMessageModal.tsx", "WhatsApp-style delete confirmation.", "Shows preview snippet, 'Delete for Me', and sender-only 'Delete for Everyone'."],
            ["components/MessageContextMenu.tsx", "Floating right-click menu.", "Quick actions for append, edit, history, and delete."],
            ["components/RecoveryPanel.tsx", "Adaptive Recovery status widget.", "Displays sync cursor, epoch version, and batch recovery state."],
        ],
        col_widths=[1.95, 1.75, 2.9]
    )

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 15: TEAMMATE STUDY & PRESENTATION SPLIT GUIDE
    # =========================================================================
    h1("Chapter 15: Teammate Study & Presentation Split Guide (25% Each)")
    p("To make sure every single teammate shines during viva and demo, here is each teammate's 1-minute talking script and the exact files they should open if an examiner asks to see code!", size=11)

    add_table(
        ["Teammate (25%)", "Your 60-Second Viva Pitch", "Files to Open in VS Code"],
        [
            ["Amey Kulkarni\n(25%)", "\"I designed our C++ OOP Architecture covering all 6 syllabus units: Encapsulation & static counters in BaseMessage, Multiple Inheritance in CollaborativeMessage & RecoveryPlan, virtual polymorphism in serialize(), file handling in AuditFileStore, custom exceptions, and generic templates like CircularBacklogBuffer. I also helped build our automated test suites.\"", "backend/oop_concepts.hpp\nbackend/oop_concepts.cpp\ntests/"],
            ["Aryan Kulkarni\n(25%)", "\"I built the TCP Socket & SQLite Persistence layer (DatabaseManager, ClientSession, ChatServer) and our Membership-Bound Adaptive Message Recovery engine. Whenever a user reconnects, we check both sequence numbers and group membership epochs so removed members can never read new messages.\"", "backend/database.hpp / .cpp\nbackend/server_enhanced.cpp\ntests/test_recovery.js"],
            ["Nachiket Kulkarni\n(25%)", "\"I built the WebSocket-to-TCP Bridge (bridge/server.js), our Live Collaborative Fill-in Message (LCFM) engine with Creator-Only Attribution Privacy, the salted PBKDF2-SHA256 Security PIN Lock, Profile backend, and Cloud Deployment on Render via Docker.\"", "bridge/server.js\nbackend/server.js\nDockerfile & render.yaml"],
            ["Prathamesh\n(25%)", "\"I crafted the React + TypeScript Frontend Dashboard: Light & Dark Mode themes, Multi-Image & Document Sharing with WhatsApp-style optimistic sending, the Profile Settings page, Web Audio notification chimes, responsive 320px–2560px layout, and our custom SocketChat domain cursor.\"", "dashboard/src/App.tsx\ndashboard/src/components/TopNav.tsx\ndashboard/src/components/WatermelonUI.tsx"],
        ],
        col_widths=[1.35, 3.35, 1.9]
    )

    callout(
        "Final Team Checklist Before Entering the Lab / Demo Room",
        "1. Everyone has read Chapter 1 (5-Year-Old Story) and Chapter 8 (7-Scene Live Demo Script).\n"
        "2. Two browser windows (Chrome + Edge) are logged in as two different PIN-protected users.\n"
        "3. Light Mode / Dark Mode, Multi-File Attachment, LCFM Specific Participants, Profile Edit, and C++ oop_concepts.hpp are ready to show in 1 click!",
        bg="ECFDF5", border="059669"
    )
