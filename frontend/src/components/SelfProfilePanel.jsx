import ChatAvatar from "./ChatAvatar";
import ProfilePortal from "./ProfilePortal";
import { useNavigate } from "react-router-dom";
const SelfProfilePanel = ({ user, onClose }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  return (
    <ProfilePortal>
      <div className="profile-overlay">
        <div className="profile-panel">
          <div className="profile-header">
            <button className="back-btn forward-fab" onClick={onClose}>
              ←
            </button>
            <span>My Profile</span>
          </div>

          <div className="profile-avatar">
            <ChatAvatar
              name={user.name}
              profileImage={user.profile_pic}
              size={120}
            />
          </div>

          <div className="profile-section">
            <label>Name</label>
            <p>{user.name}</p>
          </div>

          <div className="profile-section">
            <label>Phone</label>
            <p>{user.mobile_no}</p>
          </div>

          <div className="profile-section">
            <label>Bio</label>
            <p>{user.bio || "Hey there! I am using Chat App"}</p>
          </div>

          <div className="profile-section">
            <label>Gender</label>
            <p>{user.gender || "-"}</p>
          </div>

          <div className="profile-section profile-actions">
            <button
              className="edit-btn"
              onClick={() => navigate("/profile", { state: user })}
            >
              Edit Profile
            </button>

            <button className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </ProfilePortal>
  );
};

export default SelfProfilePanel;
