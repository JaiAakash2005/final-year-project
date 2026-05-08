// import { useContacts } from "../../hooks/useContacts";
import api from "../../components/ApiHandler";
import { useProfile } from "../../hooks/useProfile";
import ProfilePortal from "../../components/ProfilePortal";
const ShowProfile = ({ user, chat, setContacts }) => {
  const {
    setShowProfile,
    profileUser,

    setEditingName,
    editedName,
    showProfile,
    editingName,
    setEditedName,

    setProfileUser,
  } = useProfile(chat.activeChat?.userId);
  const saveContactName = async () => {
    if (!editedName.trim()) return;

    await api.put("/api/contacts/update-name", {
      userId: user.userId,
      contactUserId: profileUser.userId,
      savedName: editedName,
    });

    setProfileUser((p) => ({ ...p, name: editedName }));
    setContacts((prev) =>
      prev.map((c) =>
        c.userId === profileUser.userId ? { ...c, name: editedName } : c,
      ),
    );

    setEditingName(false);
  };
  return (
    <>
      {showProfile && profileUser && (
        <ProfilePortal>
          <div className="profile-overlay">
            <div className="profile-panel">
              <div className="profile-header">
                <button
                  className="back-btn forward-fab"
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
    </>
  );
};

export default ShowProfile;

// import api from "../../components/ApiHandler";
// import ProfilePortal from "../../components/ProfilePortal";
// import { useProfile } from "../../hooks/useProfile";

// const ShowProfile = ({ user, chat, setContacts }) => {
//   const {
//     showProfile,
//     setShowProfile,
//     profileUser,
//     editingName,
//     setEditingName,
//     editedName,
//     setEditedName,
//     setProfileUser,
//   } = useProfile(chat.activeChat?.userId);

//   if (!showProfile || !profileUser) return null;

//   const saveContactName = async () => {
//     if (!editedName.trim()) return;

//     await api.put("/api/contacts/update-name", {
//       userId: user.userId,
//       contactUserId: profileUser.userId,
//       savedName: editedName,
//     });

//     setProfileUser((p) => ({ ...p, name: editedName }));

//     setContacts((prev) =>
//       prev.map((c) =>
//         c.userId === profileUser.userId ? { ...c, name: editedName } : c,
//       ),
//     );

//     setEditingName(false);
//   };

//   return (
//     <ProfilePortal>
//       <div className="profile-overlay">
//         <div className="profile-panel">
//           <div className="profile-header">
//             <button
//               className="back-btn forward-fab"
//               onClick={() => {
//                 setShowProfile(false);
//                 setEditingName(false);
//               }}
//             >
//               ←
//             </button>
//             <span>Contact info</span>
//           </div>

//           <div className="profile-avatar">
//             <ChatAvatar
//               name={profileUser.name}
//               profileImage={profileUser.profile_pic}
//               size={120}
//             />
//           </div>

//           <div className="profile-section">
//             <label>Name</label>

//             {editingName ? (
//               <div className="edit-name-row">
//                 <input
//                   value={editedName}
//                   onChange={(e) => setEditedName(e.target.value)}
//                 />
//                 <button onClick={saveContactName}>Save</button>
//               </div>
//             ) : (
//               <div className="name-row">
//                 <span>{profileUser.name}</span>
//                 <button onClick={() => setEditingName(true)}>✎</button>
//               </div>
//             )}
//           </div>

//           <div className="profile-section">
//             <label>Phone</label>
//             <p>{profileUser.mobile_no}</p>
//           </div>

//           <div className="profile-section">
//             <label>Bio</label>
//             <p>{profileUser.bio || "Hey there! I am using Chat App"}</p>
//           </div>
//         </div>
//       </div>
//     </ProfilePortal>
//   );
// };

// export default ShowProfile;
