import { useEffect, useState } from "react";
import api from "../../components/ApiHandler";
import ProfilePortal from "../../components/ProfilePortal";
import ChatAvatar from "../../components/ChatAvatar";

const GroupDetails = ({
  show,
  onClose,
  group,
  userId,
  contacts,
  refreshGroups,
}) => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  // const user = JSON.parse(localStorage.getItem("user"));
  const isAdmin = members.find(
    (m) => m.userId === userId && m.role === "admin",
  );

  useEffect(() => {
    if (!show || !group?.groupId) return;

    const fetchMembers = async () => {
      try {
        const res = await api.get(`/api/groups/${group.groupId}/members`);
        setMembers(res.data);
      } catch (err) {
        console.error("Failed to load members");
      }
    };

    fetchMembers();
  }, [show, group?.groupId]);
  const resolveName = (member) => {
    // 1️⃣ If current logged in user
    if (member.userId === userId) {
      return "You";
    }

    // 2️⃣ If saved in contacts
    const contact = contacts.find((c) => c.userId === member.userId);
    if (contact) return contact.name;

    // 3️⃣ Fallback to username from backend
    if (member.username) return member.username;

    return "Unknown";
  };

  const handleAddMembers = async () => {
    const ids = prompt("Enter userIds comma separated");
    if (!ids) return;

    const membersToAdd = ids.split(",").map((id) => Number(id.trim()));

    try {
      setLoading(true);
      await api.post(`/api/groups/${group.groupId}/members`, {
        members: membersToAdd,
      });

      const res = await api.get(`/api/groups/${group.groupId}/members`);
      setMembers(res.data);
      refreshGroups();
    } catch (err) {
      console.error("Add member failed");
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;
  {
    console.log(group);
  }
  return (
    <ProfilePortal>
      <div className="profile-overlay">
        <div className="profile-panel">
          {/* HEADER */}
          <div className="profile-header">
            <button className="back-btn forward-fab" onClick={onClose}>
              ←
            </button>
            <span>Group info</span>
          </div>

          {/* GROUP IMAGE */}
          <div className="profile-avatar">
            <ChatAvatar
              name={group.name}
              profileImage={group.groupImage}
              size={120}
            />
          </div>

          {/* GROUP NAME */}
          <div className="profile-section">
            <label>Group name</label>
            <p>{group.name}</p>
          </div>

          {/* ADD MEMBER (ADMIN ONLY) */}
          {isAdmin && (
            <div className="profile-section">
              <button
                className="lock-btn"
                onClick={handleAddMembers}
                disabled={loading}
              >
                ➕ Add Members
              </button>
            </div>
          )}

          {/* MEMBERS LIST */}
          <div className="profile-section">
            <label>Members ({members.length})</label>

            {members.map((m) => (
              <div
                key={m.userId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center" }}>
                  <ChatAvatar
                    name={resolveName(m)}
                    profileImage={m.profile_pic}
                    size={36}
                  />
                  <div style={{ marginLeft: "10px" }}>
                    <div>{resolveName(m)}</div>
                    <small>{m.role === "admin" ? "Admin" : "Member"}</small>
                  </div>
                </div>

                {m.role === "admin" && (
                  <span
                    style={{
                      background: "#0084ff",
                      color: "white",
                      padding: "3px 8px",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  >
                    Admin
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </ProfilePortal>
  );
};

export default GroupDetails;
