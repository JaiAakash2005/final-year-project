import React from "react";

const TopBar = (style = {}) => {
  return (
    <div className="mobile-topbar" style={style}>
      <div className="mobile-brand">
        <img
          src="/assets/chat-logo.png"
          alt="ChatWave"
          className="mobile-logo"
        />
        <span className="mobile-title">ChatWave</span>
      </div>

      <button className="icon-btn">
        {" "}
        {/*onClick={toggleTheme}*/}
        🌗
      </button>
    </div>
  );
};

export default TopBar;
