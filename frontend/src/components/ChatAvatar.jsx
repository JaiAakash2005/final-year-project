import { useState, useEffect } from "react";

const ChatAvatar = ({ name, profileImage, size = "" }) => {
  const [imageOk, setImageOk] = useState(false);

  useEffect(() => {
    if (!profileImage) {
      setImageOk(false);
      return;
    }

    const img = new Image();
    img.src = `http://localhost:3000${profileImage}`; // ✅ SAME PATH

    img.onload = () => setImageOk(true);
    img.onerror = () => setImageOk(false);
  }, [profileImage]);
  const style = {
    height: size,
    width: size,
  };

  if (imageOk) {
    return (
      <img
        src={`http://localhost:3000${profileImage}`} // ✅ SAME PATH
        alt={name}
        className="chat-avatar-img"
        style={style}
      />
    );
  }

  return (
    <div className="chat-avatar" style={style}>
      {name?.[0]?.toUpperCase()}
    </div>
  );
};

export default ChatAvatar;
