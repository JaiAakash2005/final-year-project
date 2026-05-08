import React, { useState } from "react";
import { socket } from "../../socket";
import ChatAvatar from "../../components/ChatAvatar";
const ForwardMsg = ({
  filteredContacts,
  groups,
  forwardMsg,
  setForwardMsg,
  users,
}) => {
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [forwardTab, setForwardTab] = useState("direct");
  return (
    <div>
      {forwardMsg && (
        <div className="forward-overlay">
          <div className="forward-panel">
            {/* HEADER */}
            <div className="forward-header">
              <span className="forward-title">Forward message</span>
              <button
                className="forward-close"
                onClick={() => {
                  setForwardMsg(null);
                  setSelectedContacts([]);
                }}
              >
                ✕
              </button>
            </div>

            {/* TABS */}
            <div className="forward-tabs">
              <button
                className={forwardTab === "direct" ? "active" : ""}
                onClick={() => {
                  setForwardTab("direct");
                  setSelectedContacts([]);
                }}
              >
                Direct
              </button>
              <button
                className={forwardTab === "groups" ? "active" : ""}
                onClick={() => {
                  setForwardTab("groups");
                  setSelectedContacts([]);
                }}
              >
                Groups
              </button>
            </div>

            {/* LIST */}
            <div className="forward-list">
              {forwardTab === "direct" &&
                filteredContacts.map((c) => (
                  <label key={c.userId} className="forward-item">
                    <input
                      type="checkbox"
                      checked={selectedContacts.some(
                        (x) => x.receiverId === c.userId && x.type === "user",
                      )}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedContacts((prev) => [
                            ...prev,
                            { type: "user", receiverId: c.userId },
                          ]);
                        } else {
                          setSelectedContacts((prev) =>
                            prev.filter(
                              (x) =>
                                !(
                                  x.type === "user" && x.receiverId === c.userId
                                ),
                            ),
                          );
                        }
                      }}
                    />

                    <ChatAvatar
                      name={c.name}
                      profileImage={c.profile_pic}
                      size={36}
                    />
                    <span className="forward-name">{c.name}</span>
                  </label>
                ))}

              {forwardTab === "groups" &&
                groups.map((g) => (
                  <label key={g.groupKey} className="forward-item">
                    <input
                      type="checkbox"
                      checked={selectedContacts.some(
                        (x) => x.groupKey === g.groupKey && x.type === "group",
                      )}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedContacts((prev) => [
                            ...prev,
                            { type: "group", groupKey: g.groupKey },
                          ]);
                        } else {
                          setSelectedContacts((prev) =>
                            prev.filter(
                              (x) =>
                                !(
                                  x.type === "group" &&
                                  x.groupKey === g.groupKey
                                ),
                            ),
                          );
                        }
                      }}
                    />

                    <ChatAvatar
                      name={g.groupName}
                      profileImage={g.groupImage || null}
                      size={36}
                    />
                    <span className="forward-name">{g.groupName}</span>
                  </label>
                ))}
            </div>

            {/* ACTIONS */}
            <div className="forward-actions">
              <button
                className="cancel-btn"
                onClick={() => {
                  setForwardMsg(null);
                  setSelectedContacts([]);
                }}
              >
                Cancel
              </button>

              <button
                className="send-btn"
                disabled={!selectedContacts.length}
                onClick={() => {
                  socket.emit("forward-message", {
                    senderId: users.userId,
                    message: forwardMsg.message,
                    messageType: forwardMsg.message_type,
                    filePath: forwardMsg.file_path,
                    no_forward: forwardMsg.no_forward || 0,
                    targets: selectedContacts,
                  });

                  setForwardMsg(null);
                  setSelectedContacts([]);
                }}
              >
                Forward
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ForwardMsg;
