import "./ChatLayout.css";
import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ChatAvatar from "../../components/ChatAvatar";
import api from "../../components/ApiHandler";
import { socket } from "../../socket";
import ProfilePortal from "../../components/ProfilePortal";
import SelfAvatar from "../../components/SelfAvatar";
const ChatLayout = () => {
  const navigate = useNavigate();

  const [contacts, setContacts] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showProfile, setShowProfile] = useState(false);
  const [profileUser, setProfileUser] = useState(null);
  const [profileUserId, setProfileUserId] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");

  const user = JSON.parse(localStorage.getItem("user"));
  console.log("🟡 FRONTEND user from localStorage:", user);
  console.log("🟡 FRONTEND userId:", user?.userId);

  const joinedChatRef = useRef(null);

  useEffect(() => {
    if (!showProfile || !profileUserId) return;

    const fetchProfile = async () => {
      try {
        console.log("🟡 FETCHING PROFILE:", profileUserId);

        const res = await api.get(`/api/users/profile/${profileUserId}`);

        console.log("🟢 PROFILE FETCH DATA:", res.data);
        setProfileUser(res.data);
      } catch (err) {
        console.error("❌ PROFILE FETCH ERROR:", err);
      }
    };

    fetchProfile();
  }, [showProfile, profileUserId]);

  useEffect(() => {
    if (!user?.userId) return;

    api.get(`/api/contacts/${user.userId}`).then((res) => {
      setContacts(res.data);
    });
  }, [user?.userId]);

  useEffect(() => {
    if (profileUser) {
      setEditedName(profileUser.name);
    }
  }, [profileUser]);

  /* =======================
     SOCKET CONNECT (FIXED)
  ======================= */
  useEffect(() => {
    if (!user?.userId) return;

    if (!socket.connected) {
      socket.connect();
    }

    socket.emit("join", { userId: user.userId });

    socket.on("force-logout", () => {
      localStorage.clear();
      window.location.href = "/";
    });

    return () => {
      socket.off("force-logout");
    };
  }, [user?.userId]);
  /* =======================
     JOIN CHAT + LOAD MSGS
  ======================= */
  useEffect(() => {
    if (!activeChat?.chatId) return;

    // prevent duplicate join
    if (joinedChatRef.current !== activeChat.chatId) {
      socket.emit("join-chat", { chatId: activeChat.chatId });
      joinedChatRef.current = activeChat.chatId;
    }

    api.get(`/api/chat/${activeChat.chatId}`).then((res) => {
      setMessages(res.data);
    });
  }, [activeChat?.chatId]);

  /* =======================
     RECEIVE MESSAGE (FIXED)
  ======================= */
  useEffect(() => {
    const handler = (data) => {
      if (data.chat_id === activeChat?.chatId) {
        setMessages((prev) => [...prev, data]);
      }
    };

    socket.on("receive-message", handler);
    return () => socket.off("receive-message", handler);
  }, [activeChat?.chatId]);
  /* =======================
     FETCH CONTACTS
  ======================= */
  useEffect(() => {
    if (!user?.userId) return;

    api.get(`/api/contacts/${user.userId}`).then((res) => {
      setContacts(res.data);
    });
  }, [user?.userId]);

  const openChat = async (contact) => {
    const res = await api.post("/api/chat", {
      senderId: user.userId,
      receiverId: contact.userId,
    });

    const chatId = res.data.chatId;

    setActiveChat({
      chatId,
      userId: contact.userId,
      name: contact.name,
      profile_pic: contact.profile_pic,
    });
  };

  const saveContactName = async () => {
    if (!editedName.trim()) return;

    await api.put("/api/contacts/update-name", {
      userId: user.userId,
      contactUserId: profileUser.userId,
      savedName: editedName,
    });

    setProfileUser((prev) => ({
      ...prev,
      name: editedName,
    }));

    // Update chat list instantly
    setContacts((prev) =>
      prev.map((c) =>
        c.userId === profileUser.userId ? { ...c, name: editedName } : c,
      ),
    );

    setEditingName(false);
  };

  /* =======================
     SEND MESSAGE (FIXED)
  ======================= */
  const sendMessage = () => {
    if (!message.trim() || !activeChat) return;

    socket.emit("send-message", {
      chatId: activeChat.chatId,
      senderId: user.userId,
      receiverId: activeChat.userId,
      message,
      messageType: "text",
    });

    setMessage("");
  };

  /* =======================
     SEARCH (UI SAFE)
  ======================= */
  const filteredChats = useMemo(() => {
    if (!searchTerm) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().startsWith(searchTerm.toLowerCase()) ||
        c.number.startsWith(searchTerm),
    );
  }, [searchTerm, contacts]);

  return (
    <div className="app-shell">
      {/* LEFT ICON BAR */}
      <div className="icon-bar desktop-only">
        <button className="icon-btn active">💬</button>
        <button className="icon-btn" onClick={() => navigate("/llm")}>
          🤖
        </button>
        <button className="icon-btn">💰</button>
        <button
          className="icon-btn add"
          onClick={() => navigate("/addContact")}
        >
          ＋
        </button>
        <div className="icon-profile">A</div>
      </div>

      {/* CHAT LIST */}
      <div className={`chat-list-panel ${activeChat ? "hide-mobile" : ""}`}>
        <div className="chat-list-header">
          <img src="../../../assets/chat-logo.png" alt="chat-logo" width={50} />
          <h2>Chats</h2>
          <button className="icon-btn add">＋</button>
        </div>

        <input
          className="chat-search"
          placeholder="Search by name or number"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="icon-bar mobile-only">
          <button className="icon-btn active">💬</button>
          <button className="icon-btn">🤖</button>
          <button className="icon-btn">💰</button>
          <button className="icon-btn add">＋</button>
          {/* <div className="icon-profile">A</div> */}
          <SelfAvatar user={user} />
        </div>

        <div className="chat-list">
          {filteredChats.map((c) => (
            <div
              key={c.userId}
              className="chat-row"
              onClick={() => openChat(c)}
            >
              <ChatAvatar name={c.name} profileImage={c.profile_pic} />

              <div className="chat-text">
                <h4>{c.name}</h4>
                <p>{c.number}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CHAT VIEW */}
      <div className={`chat-view ${!activeChat ? "hide-mobile" : ""}`}>
        {activeChat ? (
          <>
            <div className="chat-header">
              <button className="back-btn" onClick={() => setActiveChat(null)}>
                ←
              </button>

              <div
                className="chat-user-line"
                onClick={() => {
                  console.log("PROFILE CLICK:", activeChat.userId);
                  setShowProfile(true);
                  setProfileUserId(activeChat.userId);
                }}
              >
                {console.log(activeChat.profile_pic)}
                <ChatAvatar
                  name={activeChat.name}
                  profileImage={activeChat.profile_pic}
                />

                <span className="chat-name">{activeChat.name}</span>
                <span className="chat-status off">• offline</span>
              </div>
            </div>

            <div className="chat-body">
              {messages.map((m) => (
                <div
                  key={m.message_id}
                  className={`bubble-msg ${
                    m.sender_id === user.userId ? "me" : "other"
                  }`}
                >
                  {m.message}
                </div>
              ))}
            </div>

            <div className="chat-input">
              <input
                placeholder="Type a message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              />
              <button onClick={sendMessage}>➤</button>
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
                  className="back-btn"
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
    </div>
  );
};

export default ChatLayout;
