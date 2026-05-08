import { useState } from "react";
import ChatAvatar from "../../components/ChatAvatar"; // adjust path if needed
import "./CreateGroupModal.css";
import api from "../../components/ApiHandler";
const createGroupApi = async ({ groupName, members, groupImage }) => {
  const formData = new FormData();
  formData.append("groupName", groupName);
  formData.append("members", JSON.stringify(members));

  if (groupImage) {
    formData.append("groupImage", groupImage);
  }

  const res = await api.post("/api/groups", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return res.data;
};

const CreateGroupModal = ({ contacts = [], onClose, onCreate }) => {
  const [groupName, setGroupName] = useState("");
  const [groupImage, setGroupImage] = useState(null);
  const [selectedMembers, setSelectedMembers] = useState([]);

  const toggleMember = (userId) => {
    setSelectedMembers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const handleCreate = async () => {
    if (!groupName || selectedMembers.length === 0) return;

    try {
      const result = await createGroupApi({
        groupName,
        members: selectedMembers,
        groupImage,
      });

      // ✅ inform parent (to update group list immediately)
      onCreate(result);

      onClose();
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  return (
    <>
      {/* ===== BLUR OVERLAY ===== */}
      <div className="cg-overlay" onClick={onClose} />

      {/* ===== MODAL ===== */}
      <div className="cg-modal">
        <h2 className="cg-heading">Create Group</h2>

        {/* ===== GROUP AVATAR ===== */}
        <div className="cg-avatar-section">
          <label className="cg-avatar-wrapper">
            {groupImage ? (
              <img
                src={URL.createObjectURL(groupImage)}
                alt="Group"
                className="cg-group-img"
              />
            ) : (
              <div className="cg-group-letter">
                {groupName ? groupName[0].toUpperCase() : "G"}
              </div>
            )}

            {/* Hover overlay */}
            <div className="cg-avatar-overlay">
              <span>📷</span>
            </div>

            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => setGroupImage(e.target.files[0])}
            />
          </label>
        </div>
        <p className="cg-avatar-hint">Tap to add group photo</p>

        {/* ===== GROUP NAME ===== */}
        <input
          type="text"
          className="cg-input"
          placeholder="Group name"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
        />

        {/* ===== MEMBERS ===== */}
        <div className="cg-members">
          <p className="cg-title">Add members</p>

          {contacts.map((c) => {
            const isSelected = selectedMembers.includes(c.userId);

            return (
              <div
                key={c.userId}
                className={`cg-member-row ${isSelected ? "active" : ""}`}
                onClick={() => toggleMember(c.userId)}
              >
                {/* CHAT AVATAR (REUSED) */}
                <ChatAvatar
                  name={c.name}
                  profileImage={c.profile_pic}
                  size="36"
                />

                {/* NAME */}
                <span className="cg-member-name">{c.name}</span>

                {/* CHECKBOX */}
                <input type="checkbox" checked={isSelected} readOnly />
              </div>
            );
          })}
        </div>

        {/* ===== ACTIONS ===== */}
        <div className="cg-actions">
          <button className="cg-cancel" onClick={onClose}>
            Cancel
          </button>

          <button
            className="cg-create"
            onClick={handleCreate}
            disabled={!groupName || selectedMembers.length === 0}
          >
            Create
          </button>
        </div>
      </div>
    </>
  );
};

export default CreateGroupModal;
