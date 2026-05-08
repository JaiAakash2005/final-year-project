import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import ChatLogo from "./ChatLogo";
import { useNavigate } from "react-router-dom";
const styles = {
  /* PAGE */
  page: {
    display: "flex",
    height: "100vh",
    width: "100%",
    background: "radial-gradient(circle at top, #0b1f4a, #020617)",
    color: "#fff",
  },

  /* LEFT SIDEBAR (DESKTOP ONLY) */
  sideBar: {
    width: 280,
    padding: "18px",
    flexShrink: 0,
  },

  sideCard: {
    height: "100%",
    borderRadius: 20,
    padding: "24px",
    background: "rgba(255,255,255,0.06)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
  },

  sideDot: {
    width: 14,
    height: 14,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #60A5FA, #F472B6)",
    boxShadow: "0 0 14px rgba(96,165,250,0.8)",
  },

  sideTitle: {
    marginTop: 16,
    marginBottom: 8,
    fontSize: "1.15rem",
    fontWeight: 600,
  },

  sideText: {
    fontSize: "0.85rem",
    color: "#cbd5f5",
    lineHeight: 1.5,
  },

  /* CHAT WRAPPER */
  wrapper: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    maxWidth: 960,
    margin: "0 auto",
  },

  /* HEADER */
  header: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "14px 18px",
    background: "rgba(255,255,255,0.06)",
    backdropFilter: "blur(16px)",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },

  aiDot: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #60A5FA, #F472B6)",
    boxShadow: "0 0 10px rgba(96,165,250,0.8)",
  },

  /* CHAT AREA */
  chatArea: {
    flex: 1,
    padding: "18px",
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: 14,
  },

  empty: {
    margin: "auto",
    textAlign: "center",
    maxWidth: 360,
    opacity: 0.9,
  },

  emptyTitle: {
    fontSize: "1.4rem",
    marginBottom: 6,
  },

  emptyText: {
    fontSize: "0.85rem",
    color: "#cbd5f5",
  },

  message: {
    maxWidth: "68%",
    padding: "12px 16px",
    borderRadius: 16,
    fontSize: "0.9rem",
    lineHeight: 1.5,
    backdropFilter: "blur(10px)",
    wordBreak: "break-word",
  },

  userMsg: {
    alignSelf: "flex-end",
    background: "linear-gradient(135deg, #3b82f6, #6366f1)",
  },

  aiMsg: {
    alignSelf: "flex-start",
    background: "rgba(255,255,255,0.12)",
    border: "1px solid rgba(255,255,255,0.12)",
  },

  /* THINKING DOTS */
  typing: {
    display: "flex",
    gap: 6,
  },

  dot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "#cbd5f5",
    animation: "blink 1.4s infinite both",
  },

  /* INPUT */
  inputBar: {
    display: "flex",
    gap: 10,
    padding: "14px",
    background: "rgba(255,255,255,0.06)",
    backdropFilter: "blur(16px)",
    borderTop: "1px solid rgba(255,255,255,0.08)",
  },

  input: {
    flex: 1,
    padding: "12px 14px",
    borderRadius: 12,
    border: "none",
    outline: "none",
    background: "rgba(255,255,255,0.12)",
    color: "#fff",
    fontSize: "0.9rem",
  },

  sendBtn: {
    padding: "0 18px",
    borderRadius: 12,
    border: "none",
    cursor: "pointer",
    color: "#fff",
    fontWeight: 500,
    background: "linear-gradient(135deg, #60A5FA, #F472B6)",
    whiteSpace: "nowrap",
  },
};

const AIChat = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const navigate = useNavigate();
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);

  /* RESPONSIVE HANDLER */
  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* SEND MESSAGE */
  const sendMessage = async () => {
    if (!input.trim()) return;

    const userText = input;
    setInput("");

    setMessages((prev) => [
      ...prev,
      { role: "user", text: userText },
      { role: "ai", thinking: true },
    ]);

    try {
      const res = await fetch("http://localhost:3000/ai/chat/cloud", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: userText }),
      });

      const data = await res.json();

      setMessages((prev) => [
        ...prev.slice(0, -1),
        { role: "ai", text: data.reply || "No response from AI" },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev.slice(0, -1),
        { role: "ai", text: "⚠️ AI failed to respond. Please try again." },
      ]);
    }
  };

  return (
    <div style={styles.page}>
      {/* LEFT SIDEBAR */}
      {isDesktop && (
        <div style={styles.sideBar}>
          <div style={styles.sideCard}>
            <div style={styles.sideDot} />
            <h3 style={styles.sideTitle}>AI Assistant</h3>
            <p style={styles.sideText}>
              Your local AI powered by Ollama. Ask questions, generate ideas,
              summarize chats, or get instant help.
            </p>
            <ChatLogo size={100} marginTop={"200px"} />
          </div>
        </div>
      )}

      {/* MAIN CHAT */}
      <div style={styles.wrapper}>
        <div style={styles.header}>
          <span style={styles.aiDot} />
          <button
            className="back-btn forward-fab"
            onClick={() => navigate("/chat")}
          >
            ←
          </button>
          <h2>AI Assistant</h2>
          <div className="icon-profile" style={{ display: "flex" }}>
            A
          </div>
        </div>

        <div style={styles.chatArea}>
          {messages.length === 0 ? (
            <div style={styles.empty}>
              <h3 style={styles.emptyTitle}>Ask anything ✨</h3>
              <p style={styles.emptyText}>
                Chat with your local AI model using Ollama.
              </p>
            </div>
          ) : (
            messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  ...styles.message,
                  ...(msg.role === "user" ? styles.userMsg : styles.aiMsg),
                }}
              >
                {msg.thinking ? (
                  <div style={styles.typing}>
                    <span style={{ ...styles.dot, animationDelay: "0s" }} />
                    <span style={{ ...styles.dot, animationDelay: "0.2s" }} />
                    <span style={{ ...styles.dot, animationDelay: "0.4s" }} />
                  </div>
                ) : (
                  msg.text
                )}
              </motion.div>
            ))
          )}
        </div>

        <div style={styles.inputBar}>
          <input
            style={styles.input}
            placeholder="Ask the AI something..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <button style={styles.sendBtn} onClick={sendMessage}>
            Send
          </button>
        </div>
      </div>

      {/* TYPING ANIMATION */}
      <style>
        {`
          @keyframes blink {
            0% { opacity: .2 }
            20% { opacity: 1 }
            100% { opacity: .2 }
          }
        `}
      </style>
    </div>
  );
};

export default AIChat;
