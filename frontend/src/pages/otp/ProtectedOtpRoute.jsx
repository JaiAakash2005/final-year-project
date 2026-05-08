import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "react-toastify";

const ProtectedOtpRoute = ({ children }) => {
  const [allowed, setAllowed] = useState(null);

  useEffect(() => {
    const mobileNumber = sessionStorage.getItem("number");
    const countryCode = sessionStorage.getItem("code");

    if (!mobileNumber || !countryCode) {
      toast.error("Please login first");
      setAllowed(false);
    } else {
      setAllowed(true);
    }
  }, []);

  // ⏳ Prevent render side-effects
  if (allowed === null) return null;

  if (!allowed) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedOtpRoute;
