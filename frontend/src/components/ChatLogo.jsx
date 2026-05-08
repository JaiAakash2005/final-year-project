import logo from "../../assets/chat-logo.png";

const ChatLogo = ({ size = 240, className = "", marginTop = "0px" }) => {
  return (
    <div
      style={{
        /* layout */
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "16px",
        textAlign: "center",
        marginTop: marginTop,

        /* glassmorphism */
        padding: "28px 32px",
        borderRadius: "28px",
        background: "rgba(255, 255, 255, 0.08)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",

        /* soft border + depth */
        boxShadow:
          "0 25px 60px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,255,255,0.12)",

        userSelect: "none",
      }}
    >
      <img
        src={logo}
        alt="Chat Logo"
        className={className}
        style={{
          width: size,
          height: "auto",
          pointerEvents: "none",
          //   filter:
          //     "drop-shadow(0 0 22px rgba(96,165,250,0.35)) drop-shadow(0 0 18px rgba(244,114,182,0.35))",
        }}
        draggable={false}
      />

      <h1
        style={{
          fontSize: "1.9rem",
          fontWeight: 600,
          letterSpacing: "0.6px",

          /* brand gradient text */
          background: "linear-gradient(135deg, #60A5FA, #F472B6)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",

          /* subtle glow */
          textShadow: "0 0 12px rgba(96,165,250,0.25)",

          margin: 0,
        }}
      >
        ChatWave
      </h1>
    </div>
  );
};

export default ChatLogo;
