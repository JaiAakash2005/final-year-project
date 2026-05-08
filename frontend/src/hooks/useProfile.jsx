import { useEffect, useState } from "react";
import api from "../components/ApiHandler";

export const useProfile = (userId) => {
  const [showProfile, setShowProfile] = useState(false);
  const [profileUser, setProfileUser] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");

  useEffect(() => {
    if (!showProfile || !userId) return;

    api.get(`/api/users/profile/${userId}`).then((res) => {
      setProfileUser(res.data);
      setEditedName(res.data.name);
    });
  }, [showProfile, userId]);

  return {
    showProfile,
    setShowProfile,
    profileUser,
    editingName,
    setEditingName,
    editedName,
    setEditedName,
    setProfileUser,
  };
};
