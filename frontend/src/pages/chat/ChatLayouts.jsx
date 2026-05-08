import "./ChatLayout.css";
import { useReducer } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import ChatAvatar from "../../components/ChatAvatar";
import SelfAvatar from "../../components/SelfAvatar";
import CreateGroupModal from "./CreateGroupModal";
import api from "../../components/ApiHandler";
import { useState, useRef, useEffect } from "react";
import { chatReducer, initialChatState } from "../../reducers/chatReducer";
import { useChat } from "../../hooks/useChat";
import { useContacts } from "../../hooks/useContacts";
import { useProfile } from "../../hooks/useProfile";
import { socket } from "../../socket";
import SelfProfilePanel from "../../components/SelfProfilePanel";
import PdfPreview from "./pdfPreview";
import ForwardMsg from "./ForwardMsg";
import GroupDetails from "./GroupDetails";
import ProfilePortal from "../../components/ProfilePortal";
import { useFunc } from "../../hooks/useFunc";
const ChatLayout = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const [showSelfProfile, setShowSelfProfile] = useState(false);
  const [chat, dispatchChat] = useReducer(chatReducer, initialChatState);
  const [preview, setPreview] = useState(null);
  const [forwardMsg, setForwardMsg] = useState(null);
  const [showTools, setShowTools] = useState(false);
  const [pdfPreview, setPdfPreview] = useState(null);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [myProfile, setMyProfile] = useState(null);
  const [selectedLang, setSelectedLang] = useState("ta"); // default Tamil
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedMessages, setTranslatedMessages] = useState({});
  // const [messageLanguages, setMessageLanguages] = useState({});
  const [summaryLanguage, setSummaryLanguage] = useState("en");
  const [translatedSummary, setTranslatedSummary] = useState(null);
  const [summaryMenuOpen, setSummaryMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState(null);
  const [chatSummary, setChatSummary] = useState(null);
  const [showSummaryPanel, setShowSummaryPanel] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [showGroupDetails, setShowGroupDetails] = useState(false);
  const [isUserScrollingUp, setIsUserScrollingUp] = useState(false);
  const bottomRef = useRef(null);
  const [activeTab, setActiveTab] = useState("direct");
  const messageRefs = useRef({});
  const chatBodyRef = useRef(null);
  const {
    // contacts,
    setContacts,
    searchTerm,
    setSearchTerm,
    filteredContacts,
    fetchContacts,
  } = useContacts(user?.userId);

  const {
    handleSendClick,
    handleTyping,
    selectedFile,
    setSelectedFile,
    filePreview,
    setFilePreview,
    noForward,
    setNoForward,
    replyMsg,
    setReplyMsg,
    groups,
    setGroups,
    textRef,
    loadMoreMessages,

    isLoadingMore,
  } = useChat(user?.userId, chat, dispatchChat);

  const {
    showProfile,
    editingName,
    setEditedName,
    setShowProfile,
    profileUser,
    editedName,
    setProfileUser,
    setEditingName,
  } = useProfile(chat.activeChat?.userId);
  const { formatTime, getDateLabel } = useFunc();
  const activeChatRef = useRef(null);
  useEffect(() => {
    setIsUserScrollingUp(false);
  }, [chat.activeChat?.chatId]);
  useEffect(() => {
    activeChatRef.current = chat.activeChat;
  }, [chat.activeChat]);
  useEffect(() => {
    if (!chatBodyRef.current) return;

    if (!isUserScrollingUp) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [chat.messages]);
  useEffect(() => {
    const closeMenu = () => setActiveMenu(null);
    window.addEventListener("click", closeMenu);

    return () => window.removeEventListener("click", closeMenu);
  }, []);

  // useEffect(() => {
  //   if (!chat.messages.length) return;

  //   bottomRef.current?.scrollIntoView({
  //     behavior: "auto", // change to "smooth" if you want
  //   });
  // }, [chat.activeChat?.chatId, chat.messages.length]);

  const fetchGroups = async () => {
    try {
      const res = await api.get("/api/groups");
      setGroups(res.data); // unread already from backend
    } catch (err) {
      console.error("Failed to load groups", err);
    }
  };
  useEffect(() => {
    if (!user?.userId) return;

    const handleConnect = async () => {
      console.log("Socket reconnected");

      // Rejoin personal room
      socket.emit("join", { userId: user.userId });

      // 🔥 Force initial sync
      await fetchContacts();
      await fetchGroups();
    };

    socket.on("connect", handleConnect);

    return () => {
      socket.off("connect", handleConnect);
    };
  }, []);
  useEffect(() => {
    socket.on("message-status-update", (data) => {
      // delivered update
      if (data.messageId) {
        dispatchChat({
          type: "UPDATE_MESSAGE_STATUS",
          payload: {
            messageId: data.messageId,
            status: data.status,
          },
        });
      }

      // seen update (whole chat)
      if (data.chatId && data.status === "seen") {
        dispatchChat({
          type: "MARK_CHAT_SEEN",
          payload: { chatId: data.chatId },
        });
      }
    });

    return () => socket.off("message-status-update");
  }, []);
  useEffect(() => {
    if (!chat.activeChat?.chatId) return;
    if (chat.activeChat?.isGroup) return;

    socket.emit("message-seen", {
      chatId: chat.activeChat.chatId,
      userId: user.userId,
    });
  }, [chat.activeChat?.chatId]);

  useEffect(() => {
    const handleGroupMessage = (msg) => {
      const active = activeChatRef.current;

      const isActive =
        active && active.isGroup && active.groupKey === msg.groupKey;

      // open group → just add message to chat
      if (isActive) {
        dispatchChat({ type: "ADD_MESSAGE", payload: msg });
      }

      // 🔑 always refresh group list (DB decides unread)
      fetchGroups();
    };

    socket.on("receive-group-message", handleGroupMessage);

    return () => {
      socket.off("receive-group-message", handleGroupMessage);
    };
  }, [chat.activeChat?.groupKey, chat.activeChat?.isGroup]);

  useEffect(() => {
    const handleDirectMessage = async (data) => {
      const active = activeChatRef.current;

      const isActive =
        active && !active.isGroup && active.chatId === data.chat_id;

      if (isActive) {
        dispatchChat({ type: "ADD_MESSAGE", payload: data });

        await api.post(`/api/chat/${data.chat_id}/read`);

        socket.emit("message-seen", {
          chatId: data.chat_id,
          userId: user.userId,
        });

        await fetchContacts();

        return;
      }

      // 🔵 If chat is NOT open → normal unread increment
      if (data.sender_id !== user.userId) {
        socket.emit("message-delivered", {
          messageId: data.message_id,
        });
      }

      await fetchContacts();
    };

    socket.on("receive-message", handleDirectMessage);

    return () => {
      socket.off("receive-message", handleDirectMessage);
    };
  }, []);

  useEffect(() => {
    const refresh = () => {
      fetchContacts();
      fetchGroups();
    };

    socket.on("chat-updated", refresh);

    return () => socket.off("chat-updated", refresh);
  }, []);
  const autoResize = (e) => {
    const el = e.target;

    el.style.height = "auto";

    // get actual line height from CSS
    const lineHeight = parseInt(window.getComputedStyle(el).lineHeight);

    const maxLines = 10;
    const maxHeight = lineHeight * maxLines;

    if (el.scrollHeight > maxHeight) {
      el.style.height = maxHeight + "px";
      el.style.overflowY = "auto";
    } else {
      el.style.height = el.scrollHeight + "px";
      el.style.overflowY = "hidden";
    }
  };
  const handleSummarizeUnread = async (chat) => {
    try {
      setIsSummarizing(true);

      // 🔹 Fetch unread messages from backend
      const res = await api.get(`/api/chat/${chat.chatId}/unread`);

      const unreadMessages = res.data;

      if (!unreadMessages.length) {
        alert("No unread messages");
        return;
      }

      // Combine unread messages into one text
      const combinedText = unreadMessages.map((m) => m.message).join(". ");

      // 🔹 Call summarize API
      const summaryRes = await api.post("/ai/summarize", {
        message: combinedText,
        targetLanguage: selectedLang,
      });

      setChatSummary(summaryRes.data.summary);
      setShowSummaryPanel(true);
    } catch (err) {
      console.error("Unread summarize error", err);
    } finally {
      setIsSummarizing(false);
    }
  };
  const openPreview = (data) => setPreview(data);
  const closePreview = () => setPreview(null);
  const openPdfPreview = (fileUrl) => {
    setPdfPreview(fileUrl);
  };
  useEffect(() => {
    socket.on("online-users", (users) => {
      setOnlineUsers(users);
    });

    return () => socket.off("online-users");
  }, []);
  useEffect(() => {
    socket.on("message-seen-update", ({ chatId }) => {
      dispatchChat({
        type: "MARK_CHAT_SEEN",
        payload: { chatId },
      });
    });

    return () => socket.off("message-seen-update");
  }, []);

  useEffect(() => {
    fetchGroups();
  }, []);

  useEffect(() => {
    if (!user.userId) return;

    const fetchMyProfile = async () => {
      try {
        const res = await api.get("/me");
        setMyProfile(res.data);
      } catch (err) {
        console.error("Failed to fetch my profile", err);
      }
    };

    fetchMyProfile();
  }, [user.userId]);

  useEffect(() => {
    socket.on("group-added", (group) => {
      setGroups((prev) => {
        const exists = prev.some((g) => g.groupKey === group.groupKey);
        return exists ? prev : [group, ...prev];
      });
    });

    return () => socket.off("group-added");
  }, []);
  const handleTranslateMessage = async (msg, lang) => {
    try {
      const res = await api.post("/ai/translate", {
        message: msg.message,
        targetLanguage: lang,
      });

      setTranslatedMessages((prev) => ({
        ...prev,
        [msg.message_id]: res.data.translated_text,
      }));

      setActiveMenu(null); // 🔥 Close menu properly
    } catch (err) {
      console.error("Translation error", err);
    }
  };

  const handleTranslateClick = async () => {
    if (!chat.input.trim()) {
      alert("Enter a message to translate");
      return;
    }

    try {
      setIsTranslating(true);

      const res = await api.post("/ai/translate", {
        message: chat.input,
        targetLanguage: selectedLang,
      });

      const translatedText = res.data.translated_text;

      // Smooth replace animation
      dispatchChat({ type: "SET_INPUT", payload: "" });

      setTimeout(() => {
        dispatchChat({ type: "SET_INPUT", payload: translatedText });
        setIsTranslating(false);
      }, 200);
    } catch (err) {
      console.error("Translation failed", err);
      setIsTranslating(false);
    }
  };

  const sortedDirectContacts = [...filteredContacts].sort((a, b) => {
    const t1 = a.lastMessageAt || 0;
    const t2 = b.lastMessageAt || 0;
    return new Date(t2) - new Date(t1);
  });

  const sortedGroups = [...groups].sort((a, b) => {
    const t1 = a.lastMessageAt || 0;
    const t2 = b.lastMessageAt || 0;
    return new Date(t2) - new Date(t1);
  });
  const resolveGroupSenderName = (senderId) => {
    if (senderId === user.userId) return "You";

    const contact = sortedGroups.find((c) => c.userId === senderId);
    return contact ? contact.name : "Unknown";
  };

  const openChat = async (contact) => {
    const res = await api.post("/api/chat", {
      senderId: user.userId,
      receiverId: contact.userId,
    });

    dispatchChat({
      type: "SET_ACTIVE_CHAT",
      payload: {
        isGroup: false,
        chatId: res.data.chatId,
        userId: contact.userId,
        name: contact.name,
        profile_pic: contact.profile_pic,
        number: contact.number,
      },
    });
    await api.post(`/api/chat/${res.data.chatId}/read`);
    await fetchContacts();
  };
  const openGroup = async (g) => {
    dispatchChat({
      type: "SET_ACTIVE_CHAT",
      payload: {
        isGroup: true,
        groupId: g.groupId,
        groupKey: g.groupKey,
        name: g.groupName,
      },
    });

    socket.emit("join-group", {
      groupKey: g.groupKey,
      userId: user.userId,
    });

    await api.post(`/api/groups/${g.groupId}/read`);
    await fetchGroups();
  };

  const saveContactName = async () => {
    if (!editedName.trim()) return;

    await api.put("/api/contacts/update-name", {
      userId: user.userId,
      contactUserId: profileUser.userId,
      savedName: editedName,
    });

    setProfileUser((p) => ({ ...p, name: editedName }));
    setContacts((prev) =>
      prev.map((c) =>
        c.userId === profileUser.userId ? { ...c, name: editedName } : c,
      ),
    );
    dispatchChat({
      type: "UPDATE_ACTIVE_CHAT_NAME",
      payload: {
        userId: profileUser.userId,
        name: editedName,
      },
    });

    setEditingName(false);
  };

  const scrollToMessage = (messageId) => {
    const el = messageRefs.current[messageId];
    if (!el) return;

    el.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    el.classList.add("highlight-message");

    setTimeout(() => {
      el.classList.remove("highlight-message");
    }, 1500);
  };
  const handleScroll = async () => {
    if (!chatBodyRef.current) return;

    const { scrollTop } = chatBodyRef.current;

    if (scrollTop < 100) {
      setIsUserScrollingUp(true);
    }

    if (scrollTop <= 50) {
      const prevHeight = chatBodyRef.current.scrollHeight;

      await loadMoreMessages();

      const newHeight = chatBodyRef.current.scrollHeight;

      chatBodyRef.current.scrollTop = newHeight - prevHeight;
    }
  };

  const typingUsers = chat.typingUsers?.[chat.activeChat?.chatId] || [];

  const filteredTyping = typingUsers.filter((id) => id !== user.userId);

  return (
    <div className="app-shell">
      {/* LEFT ICON BAR */}
      <div className="icon-bar icon-bar-desktop desktop-only">
        <button className="icon-btn icon-chat active">💬</button>

        <button
          className="icon-btn icon-glass"
          onClick={() => navigate("/llm")}
        >
          <img
            src="../../../assets/ai-logo.png"
            alt="AI"
            className="icon-img"
            style={{ height: "100%", width: "100%" }}
          />
        </button>

        <button
          className="icon-btn icon-glass"
          onClick={() => navigate("/email")}
        >
          <img
            src="../../../assets/email-logo.png"
            alt="Email"
            className="icon-img"
            style={{ height: "100%", width: "100%", marginTop: "17px" }}
          />
        </button>

        <button
          className="icon-btn icon-add"
          onClick={() => navigate("/addContact")}
        >
          ＋
        </button>

        {/* <div className="icon-profile">A</div> */}
        <SelfAvatar
          user={myProfile || user} // fallback only until loaded
          onClick={() => setShowSelfProfile(true)}
        />
      </div>
      {showSelfProfile && myProfile && (
        <SelfProfilePanel
          user={myProfile}
          onClose={() => setShowSelfProfile(false)}
        />
      )}

      {/* CHAT LIST */}
      <div
        className={`chat-list-panel ${chat.activeChat ? "hide-mobile" : ""}`}
      >
        <div className="chat-list-header">
          <img src="../../../assets/chat-logo.png" alt="chat-logo" width={50} />
          <h2>Chats</h2>
          <button
            className="icon-btn add"
            onClick={() => setShowCreateGroup(true)}
          >
            ＋
          </button>
        </div>

        <input
          className="chat-search"
          placeholder="Search by name or number"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        {/* MOBILE ICON BAR */}
        <div className="icon-bar icon-bar-mobile mobile-only">
          <button className="icon-btn icon-chat active">💬</button>

          <button
            className="icon-btn icon-glass"
            onClick={() => navigate("/llm")}
          >
            <img
              src="../../../assets/ai-logo.png"
              alt="AI"
              className="icon-img"
              style={{ height: "100%", width: "100%" }}
            />
          </button>

          <button
            className="icon-btn icon-glass"
            onClick={() => navigate("/email")}
          >
            <img
              src="../../../assets/email-logo.png"
              alt="Email"
              className="icon-img"
              style={{ height: "100%", width: "100%", marginTop: "17px" }}
            />
          </button>

          <button
            className="icon-btn icon-add"
            onClick={() => navigate("/addContact")}
          >
            ＋
          </button>

          <SelfAvatar
            user={myProfile || user} // fallback only until loaded
            onClick={() => setShowSelfProfile(true)}
          />
        </div>

        {/* DIRECT | GROUPS TABS */}
        <div className="chat-tabs">
          <button
            className={activeTab === "direct" ? "active" : ""}
            onClick={() => setActiveTab("direct")}
          >
            Direct
          </button>

          <button
            className={activeTab === "groups" ? "active" : ""}
            onClick={() => setActiveTab("groups")}
          >
            Groups
          </button>
        </div>

        <div className="chat-list">
          {activeTab === "direct" &&
            sortedDirectContacts.map((c) => (
              <motion.div
                key={c.userId}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 500,
                  damping: 35,
                }}
                className="chat-row"
                onClick={() => openChat(c)}
              >
                <ChatAvatar name={c.name} profileImage={c.profile_pic} />

                <div className="chat-text">
                  {/* <h4>
                    {c.name}
                    {c.unread > 0 && (
                      <span className="unread-badge">{c.unread}</span>
                    )}
                    
                  </h4> */}
                  <h4>
                    {c.name}
                    {Number(c.unread) > 0 && (
                      <span className="unread-badge">{c.unread}</span>
                    )}
                    {Number(c.unread) >= 4 && (
                      <>
                        <button
                          className="summarize-icon forward-fab "
                          onClick={(e) => {
                            e.stopPropagation(); // prevent openChat
                            handleSummarizeUnread(c);
                          }}
                        >
                          {isSummarizing ? "..." : "🧠"}
                        </button>
                      </>
                    )}
                  </h4>
                  <p>{c.number}</p>
                </div>
              </motion.div>
            ))}

          {activeTab === "groups" &&
            sortedGroups.map((g) => (
              <motion.div
                key={g.groupKey}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 500,
                  damping: 35,
                }}
                className="chat-item"
                onClick={() => openGroup(g)}
              >
                <ChatAvatar
                  name={g.groupName}
                  profileImage={g.groupImage || null}
                  size={42}
                />

                <div className="chat-text">
                  <h4 className="chat-name">
                    {g.groupName}
                    {g.unread > 0 && (
                      <span className="unread-badge">{g.unread}</span>
                    )}
                  </h4>

                  <span className="chat-sub">Group</span>
                </div>
              </motion.div>
            ))}
        </div>
      </div>

      {/* CHAT VIEW */}
      <div className={`chat-view ${!chat.activeChat ? "hide-mobile" : ""}`}>
        {chat.activeChat ? (
          <>
            {/* CHAT HEADER */}
            <div className="chat-header">
              <button
                className="back-btn forward-fab"
                onClick={() =>
                  dispatchChat({ type: "SET_ACTIVE_CHAT", payload: null })
                }
              >
                ←
              </button>

              <div
                className="chat-user-line"
                onClick={() => {
                  if (chat.activeChat?.isGroup) {
                    setShowGroupDetails(true);
                  } else {
                    setShowProfile(true);
                  }
                }}
              >
                <ChatAvatar
                  name={chat.activeChat.name}
                  profileImage={chat.activeChat.profile_pic}
                />
                <span className="chat-name">{chat.activeChat.name}</span>
                <span className="chat-status" style={{ marginTop: "3px" }}>
                  {onlineUsers.includes(chat.activeChat.userId) && (
                    <>
                      <span className="online-dot" />
                      <span className="online-text">Online</span>
                    </>
                  )}
                </span>
                {filteredTyping.length > 0 && (
                  <div className="typing-indicator">typing...</div>
                )}
                <div>
                  {chat.activeChat.name === "Unknown" && (
                    <button
                      className="icon-btn icon-add header-add-btn"
                      onClick={(e) => {
                        e.stopPropagation(); // prevent profile open
                        navigate("/addContact", {
                          state: {
                            name: chat.activeChat.name,
                            mobile: chat.activeChat.number, // make sure this exists
                          },
                        });
                      }}
                    >
                      ＋
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div
              className="chat-body"
              ref={chatBodyRef}
              onScroll={handleScroll}
            >
              {isLoadingMore && (
                <div className="loader-top">
                  <span className="dot"></span>
                  <span className="dot"></span>
                  <span className="dot"></span>
                </div>
              )}
              {chat.messages.map((m, index) => {
                const currentLabel = getDateLabel(m.created_at);
                const prevLabel =
                  index > 0
                    ? getDateLabel(chat.messages[index - 1].created_at)
                    : null;

                const showDateSeparator = currentLabel !== prevLabel;
                const isMe = m.sender_id === user.userId;

                const type = m.message_type;
                const filePath = m.file_path || null;
                const fileUrl = filePath
                  ? `http://localhost:3000${filePath}`
                  : null;
                const safePath = filePath?.toLowerCase() || "";

                const isImage =
                  type === "file" &&
                  filePath &&
                  /\.(png|jpg|jpeg|gif|webp)$/i.test(filePath);
                const isVideo =
                  type === "file" &&
                  filePath &&
                  /\.(mp4|webm)$/i.test(filePath);
                // const isPDF =
                //   type === "file" && filePath && /\.pdf$/i.test(filePath);
                const isPDF = safePath.endsWith(".pdf");
                const isOtherFile =
                  type === "file" && filePath && !isImage && !isVideo && !isPDF;
                const canForward = m.no_forward === 0;

                return (
                  <div
                    key={m.message_id}
                    id={`msg-${m.message_id}`}
                    ref={(el) => {
                      if (el) messageRefs.current[m.message_id] = el;
                    }}
                  >
                    {/* DATE SEPARATOR */}
                    {showDateSeparator && (
                      <div className="date-separator">
                        <span>{currentLabel}</span>
                      </div>
                    )}

                    {/* MESSAGE */}
                    <div className={`message-row ${isMe ? "me" : "other"}`}>
                      {/* ROUND FORWARD BUTTON (ONLY ONCE) */}

                      {canForward && (
                        <button
                          className="forward-fab"
                          onClick={() => setForwardMsg(m)}
                          title="Forward"
                        >
                          ➦
                        </button>
                      )}
                      <button
                        className="forward-fab as-reply"
                        onClick={() => setReplyMsg(m)}
                        title="Reply"
                      >
                        ↩
                      </button>

                      {/* TEXT MESSAGE */}
                      {type === "text" && (
                        <div className="bubble-msg">
                          {/* 🔁 REPLY PREVIEW */}
                          {chat.activeChat?.isGroup && !isMe && (
                            <div className="message-sender">
                              {resolveGroupSenderName(m.sender_id)}
                            </div>
                          )}

                          {m.reply_to && (
                            <div className="reply-bubble">
                              <span className="reply-line" />
                              <span
                                className="reply-snippet clickable"
                                onClick={() => scrollToMessage(m.reply_to)}
                              >
                                {chat.messages.find(
                                  (x) => x.message_id === m.reply_to,
                                )?.message || "Original message"}
                              </span>
                            </div>
                          )}

                          {/* 💬 MESSAGE + 3 DOT INLINE */}
                          <div className="message-inline">
                            <div className="message-text">{m.message}</div>

                            <div className="message-actions">
                              <button
                                className="three-dot-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenu(
                                    activeMenu === m.message_id
                                      ? null
                                      : m.message_id,
                                  );
                                }}
                              >
                                ⋮
                              </button>

                              {activeMenu === m.message_id && (
                                <div className="message-menu">
                                  <div className="menu-title">Translate to</div>

                                  {[
                                    "ta",
                                    "en",
                                    "hi",
                                    "kn",
                                    "mr",
                                    "ml",
                                    "te",
                                    "ne",
                                  ].map((lang) => (
                                    <div
                                      key={lang}
                                      className="menu-item clickable"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleTranslateMessage(m, lang);
                                      }}
                                    >
                                      {lang.toUpperCase()}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* 🌍 TRANSLATED MESSAGE */}
                          {translatedMessages[m.message_id] && (
                            <div className="translated-box">
                              {translatedMessages[m.message_id]}
                            </div>
                          )}

                          <div className="message-meta">
                            <span className="message-time">
                              {formatTime(m.created_at)}
                            </span>

                            {isMe && (
                              <span className={`tick ${m.status || "sent"}`}>
                                {(!m.status || m.status === "sent") && "✓"}
                                {m.status === "delivered" && "✓✓"}
                                {m.status === "seen" && "✓✓"}
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* IMAGE MESSAGE */}
                      {isImage && (
                        <div className="media-message">
                          {/* 🔁 REPLY PREVIEW */}
                          {chat.activeChat?.isGroup && !isMe && (
                            <div className="message-sender">
                              {resolveGroupSenderName(m.sender_id)}
                            </div>
                          )}
                          {m.reply_to && (
                            <div className="reply-bubble">
                              <span className="reply-line" />
                              <span className="reply-snippet">
                                {chat.messages.find(
                                  (x) => x.message_id === m.reply_to,
                                )?.message || "Media"}
                              </span>
                            </div>
                          )}

                          <img
                            src={fileUrl}
                            alt="uploaded"
                            className={canForward ? "" : "locked-media"}
                            onClick={() =>
                              openPreview({ type: "image", src: fileUrl })
                            }
                          />

                          <span className="message-time">
                            {formatTime(m.created_at)}
                          </span>
                        </div>
                      )}

                      {/* VIDEO MESSAGE */}
                      {isVideo && (
                        <div
                          className={`media-message ${m.no_forward ? "no-copy" : ""}`}
                        >
                          {chat.activeChat?.isGroup && !isMe && (
                            <div className="message-sender">
                              {resolveGroupSenderName(m.sender_id)}
                            </div>
                          )}
                          <video
                            controls
                            onClick={() =>
                              openPreview({ type: "video", src: fileUrl })
                            }
                          >
                            <source src={fileUrl} />
                          </video>
                          <span className="message-time">
                            {formatTime(m.created_at)}
                          </span>
                        </div>
                      )}
                      {isPDF && (
                        <div className="pdf-message">
                          {chat.activeChat?.isGroup && !isMe && (
                            <div className="message-sender">
                              {resolveGroupSenderName(m.sender_id)}
                            </div>
                          )}

                          <div
                            className="pdf-card clickable"
                            onClick={() => openPdfPreview(fileUrl)}
                          >
                            <div className="pdf-icon">📄</div>

                            <div className="pdf-info">
                              <span className="pdf-name">
                                {filePath.split("/").pop()}
                              </span>
                              <span className="pdf-sub">
                                {canForward
                                  ? "Tap to view"
                                  : "View only (Download disabled)"}
                              </span>
                            </div>
                          </div>

                          {/* 🔥 Download only if unlocked */}
                          {m.no_forward === 0 && (
                            <a
                              href={fileUrl}
                              download
                              className="pdf-download-btn"
                            >
                              ⬇ Download
                            </a>
                          )}

                          <span className="message-time">
                            {formatTime(m.created_at)}
                          </span>
                        </div>
                      )}

                      {/* FILE MESSAGE */}
                      {isOtherFile && (
                        <div className="file-message">
                          {chat.activeChat?.isGroup && !isMe && (
                            <div className="message-sender">
                              {resolveGroupSenderName(m.sender_id)}
                            </div>
                          )}

                          <div
                            className="file-card clickable"
                            onClick={() => {
                              if (canForward) {
                                window.open(fileUrl, "_blank");
                              } else {
                                window.open(fileUrl, "_blank");
                                // still open — browser decides preview
                              }
                            }}
                          >
                            <div className="file-icon">📁</div>

                            <div className="file-details">
                              <span className="file-name">
                                {filePath.split("/").pop()}
                              </span>
                              <span className="file-sub">
                                {canForward
                                  ? "Tap to open"
                                  : "View only (Download disabled)"}
                              </span>
                            </div>

                            {canForward && (
                              <a
                                href={fileUrl}
                                download
                                className="file-download-btn"
                                onClick={(e) => e.stopPropagation()}
                              >
                                ⬇
                              </a>
                            )}
                          </div>

                          <span className="message-time">
                            {formatTime(m.created_at)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* CHAT INPUT */}
            {selectedFile && (
              <div className="file-preview">
                {/* IMAGE */}
                {filePreview !== "file" &&
                  selectedFile.type.startsWith("image") && (
                    <img src={filePreview} alt="preview" />
                  )}

                {/* VIDEO */}
                {filePreview !== "file" &&
                  selectedFile.type.startsWith("video") && (
                    <video controls>
                      <source src={filePreview} />
                    </video>
                  )}

                {/* OTHER FILE */}
                {filePreview === "file" && (
                  <div className="file-preview-card">
                    📎 {selectedFile.name}
                  </div>
                )}

                <div className="preview-actions">
                  <button
                    className={`lock-btn ${noForward ? "active" : ""}`}
                    onClick={() => setNoForward((prev) => !prev)}
                  >
                    🔒 {noForward ? "Forward disabled" : "Disable forward"}
                  </button>

                  <button
                    className="remove-preview"
                    onClick={() => {
                      setSelectedFile(null);
                      setFilePreview(null);
                      setNoForward(false);
                    }}
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}
            {replyMsg && (
              <div className="reply-preview">
                <div className="reply-content">
                  <span className="reply-label">Replying to </span>

                  <span className="reply-text">
                    {replyMsg.message_type === "text"
                      ? replyMsg.message
                      : replyMsg.message_type === "file"
                        ? "📎 File"
                        : "Media"}
                  </span>
                </div>

                <button
                  className="reply-cancel"
                  onClick={() => setReplyMsg(null)}
                >
                  ✕
                </button>
              </div>
            )}
            {/* MOBILE TOOLS MENU */}
            <AnimatePresence>
              {showTools && (
                <motion.div
                  className="tools-menu"
                  initial={{ opacity: 0, y: 40, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 30, scale: 0.9 }}
                  transition={{ duration: 0.25 }}
                >
                  <label
                    htmlFor="fileUpload"
                    className="tool-item"
                    onClick={() => setShowTools(false)}
                  >
                    📎 Upload File
                  </label>

                  <button
                    className="tool-item"
                    onClick={() => {
                      setNoForward((prev) => !prev);
                      setShowTools(false);
                    }}
                  >
                    {noForward ? "🔒 Lock ON" : "🔓 Lock OFF"}
                  </button>

                  <select
                    className="tool-item"
                    value={selectedLang}
                    onChange={(e) => {
                      setSelectedLang(e.target.value);
                      setShowTools(false);
                    }}
                  >
                    <option value="ta">TA</option>
                    <option value="en">EN</option>
                    <option value="hi">HI</option>
                    <option value="kn">KN</option>
                    <option value="mr">MR</option>
                    <option value="ml">ML</option>
                    <option value="te">TE</option>
                    <option value="ne">NE</option>
                  </select>

                  <button
                    className="tool-item"
                    onClick={() => {
                      handleTranslateClick();
                      setShowTools(false);
                    }}
                  >
                    🌍 Translate
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="chat-input">
              {/* DESKTOP + (UPLOAD) */}
              <label
                htmlFor="fileUpload"
                className="icon-btn add plus-desktop"
                style={{ borderRadius: "50%", cursor: "pointer" }}
              >
                ＋
              </label>

              {/* MOBILE + (MENU) */}
              <motion.button
                className="icon-btn add plus-mobile"
                style={{ display: "none" }}
                whileTap={{ scale: 0.9 }}
                whileHover={{ scale: 1.05 }}
                onClick={() => setShowTools((prev) => !prev)}
              >
                ＋
              </motion.button>

              {/* FILE INPUT */}
              <input
                type="file"
                id="fileUpload"
                hidden
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (!file) return;

                  setSelectedFile(file);

                  if (file.type.startsWith("image")) {
                    setFilePreview(URL.createObjectURL(file));
                  } else if (file.type.startsWith("video")) {
                    setFilePreview(URL.createObjectURL(file));
                  } else {
                    setFilePreview("file");
                  }

                  e.target.value = "";
                }}
              />

              {/* TEXTAREA */}
              <textarea
                ref={textRef}
                rows="1"
                placeholder="Type a message..."
                value={chat.input}
                onChange={(e) => {
                  dispatchChat({ type: "SET_INPUT", payload: e.target.value });
                  handleTyping();
                  autoResize(e);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendClick();
                  }
                }}
              />

              {/* LOCK */}
              <button
                className="desktop-only-tool"
                onClick={() => setNoForward((prev) => !prev)}
              >
                {noForward ? "🔒" : "🔓"}
              </button>

              {/* LANGUAGE */}
              <select
                className="translate-select desktop-only-tool"
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
              >
                <option value="ta">TA</option>
                <option value="en">EN</option>
                <option value="hi">HI</option>
                <option value="kn">KN</option>
                <option value="mr">MR</option>
                <option value="ml">ML</option>
                <option value="te">TE</option>
                <option value="ne">NE</option>
              </select>

              {/* TRANSLATE */}
              <motion.button
                whileTap={{ scale: 0.9 }}
                whileHover={{ scale: 1.05 }}
                onClick={handleTranslateClick}
                className="translate-btn desktop-only-tool"
              >
                {isTranslating ? "..." : "🌍"}
              </motion.button>

              {/* SEND */}
              <button
                onClick={handleSendClick}
                disabled={isTranslating}
                className={`send-btn ${isTranslating ? "disabled" : ""}`}
              >
                ➤
              </button>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <h2>Select a chat</h2>
            <p>Start messaging 💬</p>
          </div>
        )}
      </div>

      {showProfile && profileUser && (
        <ProfilePortal>
          <div className="profile-overlay">
            <div className="profile-panel">
              <div className="profile-header">
                <button
                  className="back-btn forward-fab"
                  onClick={() => {
                    setShowProfile(false);
                    setEditingName(false);
                  }}
                >
                  ←
                </button>
                <span>Contact info</span>
              </div>

              <div className="profile-avatar">
                <ChatAvatar
                  name={profileUser.name}
                  profileImage={profileUser.profile_pic}
                  size={120}
                />
              </div>

              <div className="profile-section">
                <label>Name</label>

                {editingName ? (
                  <div className="edit-name-row">
                    <input
                      value={editedName}
                      onChange={(e) => setEditedName(e.target.value)}
                    />
                    <button onClick={saveContactName}>Save</button>
                  </div>
                ) : (
                  <div className="name-row">
                    <span>{profileUser.name}</span>
                    <button onClick={() => setEditingName(true)}>✎</button>
                  </div>
                )}
              </div>

              <div className="profile-section">
                <label>Phone</label>
                <p>{profileUser.mobile_no}</p>
              </div>

              <div className="profile-section">
                <label>Bio</label>
                <p>{profileUser.bio || "Hey there! I am using Chat App"}</p>
              </div>
            </div>
          </div>
        </ProfilePortal>
      )}

      {preview && (
        <div className="media-preview-overlay">
          <button className="close-preview" onClick={closePreview}>
            ✕
          </button>

          <a href={preview.src} download className="download-preview">
            ⬇
          </a>

          {preview.type === "image" && <img src={preview.src} alt="preview" />}

          {preview.type === "video" && (
            <video controls autoPlay>
              <source src={preview.src} />
            </video>
          )}
        </div>
      )}
      <ForwardMsg
        filteredContacts={filteredContacts}
        groups={groups}
        user={user}
        forwardMsg={forwardMsg}
        setForwardMsg={setForwardMsg}
        users={user}
      />

      {pdfPreview && (
        <PdfPreview setPdfPreview={setPdfPreview} pdfPreview={pdfPreview} />
      )}

      {showCreateGroup && (
        <CreateGroupModal
          contacts={filteredContacts}
          onClose={() => setShowCreateGroup(false)}
          onCreate={(newGroup) => {
            setGroups((prev) => [newGroup, ...prev]);
          }}
        />
      )}
      <GroupDetails
        show={showGroupDetails}
        onClose={() => setShowGroupDetails(false)}
        group={chat.activeChat}
        userId={user.userId}
        contacts={sortedDirectContacts}
        refreshGroups={fetchGroups}
      />
      {showSummaryPanel && (
        <div className="summary-overlay">
          <div className="summary-card">
            <div className="summary-header">
              <div className="summary-title">🧠 Unread Summary</div>

              <div className="summary-actions">
                <button
                  className="summary-three-dot"
                  onClick={() => setSummaryMenuOpen(!summaryMenuOpen)}
                >
                  ⋮
                </button>

                {summaryMenuOpen && (
                  <div className="summary-menu">
                    {["en", "ta", "hi", "kn", "mr", "ml", "te", "ne"].map(
                      (lang) => (
                        <div
                          key={lang}
                          className="summary-menu-item"
                          onClick={async () => {
                            setSummaryLanguage(lang);
                            setSummaryMenuOpen(false);

                            if (lang === "en") {
                              setTranslatedSummary(null);
                              return;
                            }

                            const res = await api.post("/ai/translate", {
                              message: chatSummary,
                              targetLanguage: lang,
                            });

                            setTranslatedSummary(res.data.translated_text);
                          }}
                        >
                          {lang.toUpperCase()}
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="summary-body">
              {translatedSummary || chatSummary}
            </div>

            <div className="summary-footer">
              <button
                className="summary-ok"
                onClick={() => setShowSummaryPanel(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ChatLayout;
