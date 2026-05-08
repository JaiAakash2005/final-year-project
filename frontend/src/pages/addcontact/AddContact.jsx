import "../otp/Otp.css";
import { useState } from "react";
import { motion } from "framer-motion";
// import { useTheme } from "../../context/ThemeContext";
import api from "../../components/ApiHandler";
import { toast } from "react-toastify";
import ChatLogo from "../../components/ChatLogo";
import TopBar from "../../components/TopBar";
import { useNavigate, useLocation } from "react-router-dom";
/* Animations */
const container = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const formAnim = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const itemAnim = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

const AddContact = () => {
  // const { toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    name: "",
    mobile: location.state?.mobile || "",
  });

  const [checking, setChecking] = useState(false);
  const [contactExists, setContactExists] = useState(null); // null | true | false
  const [contactUserId, setContactUserId] = useState(null);
  const [contactAdded, setContactAdded] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });

    // 🔥 RESET STATE ON CHANGE
    setContactExists(null);
    setContactUserId(null);
    setContactAdded(false);
  };

  const checkContact = async () => {
    if (!form.name || !form.mobile) {
      toast.warning("Please enter name and mobile number");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Session expired. Please login again.");
      return;
    }

    try {
      setChecking(true);

      const res = await api.post("/contacts/check", {
        mobileNumber: form.mobile,
      });

      if (res.data?.exists) {
        setContactExists(true);
        setContactUserId(res.data.userId);
        toast.success("User found on RealChat 🎉");
      } else {
        setContactExists(false);
        toast.info("User not on RealChat yet");
      }
    } catch (err) {
      console.error(err);
      toast.error("Unable to check contact");
    } finally {
      setChecking(false);
    }
  };

  const addContact = async () => {
    if (contactAdded) return;

    const token = localStorage.getItem("token");

    try {
      await api.post(
        "/contacts/add",
        {
          contactUserId,
          contactName: form.name,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      toast.success("Contact added successfully ✅");
      setContactAdded(true);
      navigate("/chat");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add contact");
    }
  };

  const sendInvite = () => {
    const text = encodeURIComponent(
      "Join me on RealChat 🚀 https://realchat.app",
    );
    window.open(`https://wa.me/91${form.mobile}?text=${text}`, "_blank");
  };

  /* ======================
     MAIN BUTTON HANDLER
  ====================== */
  const handleMainAction = async () => {
    if (checking || contactAdded) return;

    if (contactExists === null) {
      await checkContact();
    } else if (contactExists === true) {
      await addContact();
    } else {
      sendInvite();
    }
  };

  return (
    <div>
      <TopBar />
      <div className="login-wrapper">
        <motion.div
          className="login-card"
          layoutId="auth-card"
          variants={container}
          initial="hidden"
          animate="visible"
          exit={{ opacity: 0, y: -20 }}
        >
          {/* Left */}
          <div className="login-left">
            <div className="chat-graphic">
              <ChatLogo size={200} marginTop={"-57px"} />
            </div>
          </div>

          {/* Right */}
          <div className="login-right">
            <div>
              <button
                className="back-btn forward-fab"
                onClick={() => navigate("/chat")}
                style={{ display: "flex" }}
              >
                ←
              </button>
              <h1>Add Contact</h1>
            </div>

            <p className="subtitle">Add friends using their mobile number</p>

            <motion.div
              className="otp-form"
              variants={formAnim}
              initial="hidden"
              animate="visible"
            >
              <motion.input
                variants={itemAnim}
                type="text"
                name="name"
                placeholder="Contact Name"
                value={form.name}
                onChange={handleChange}
              />

              <motion.input
                variants={itemAnim}
                type="tel"
                name="mobile"
                placeholder="Mobile Number"
                value={form.mobile}
                onChange={handleChange}
              />

              {/* SINGLE SMART BUTTON */}
              <motion.button
                type="button"
                className="verify-btn"
                whileTap={{ scale: 0.97 }}
                disabled={checking || contactAdded}
                onClick={handleMainAction}
              >
                {checking
                  ? "Checking..."
                  : contactAdded
                    ? "Contact Added"
                    : contactExists === null
                      ? "Continue"
                      : contactExists
                        ? "Add Contact"
                        : "Send Invite"}
              </motion.button>

              {/* STATUS MESSAGE */}
              {contactExists !== null && !contactAdded && (
                <motion.p
                  variants={itemAnim}
                  className="info"
                  style={{ textAlign: "center", marginTop: "1rem" }}
                >
                  {contactExists
                    ? "User found on RealChat 🎉"
                    : "User not on RealChat yet 😕"}
                </motion.p>
              )}

              {contactAdded && (
                <motion.p
                  className="info"
                  style={{
                    textAlign: "center",
                    marginTop: "1rem",
                    color: "green",
                  }}
                >
                  Contact already added ✅
                </motion.p>
              )}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AddContact;
