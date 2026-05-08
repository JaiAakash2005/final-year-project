import "./SelfProfilePanel.css";

const SelfAvatar = ({ user, onClick }) => {
  return (
    <div
      className="self-avatar-wrapper"
      onClick={onClick}
      role="button"
      title="Profile"
    >
      {user?.profile_pic ? (
        <img
          src={`http://localhost:3000${user.profile_pic}`}
          alt={user.name}
          className="self-avatar-img"
        />
      ) : (
        <div className="self-avatar-letter">
          {user?.name?.[0]?.toUpperCase()}
        </div>
      )}
    </div>
  );
};

export default SelfAvatar;
