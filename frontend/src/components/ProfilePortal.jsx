import { createPortal } from "react-dom";

const ProfilePortal = ({ children }) => {
  return createPortal(children, document.body);
};

export default ProfilePortal;
