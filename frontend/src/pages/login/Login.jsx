import "./Login.css";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useState } from "react";
import { toast } from "react-toastify";
import ChatLogo from "../../components/ChatLogo";
import TopBar from "../../components/TopBar";
import api from "../../components/ApiHandler";
/* Animations */
const container = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const leftAnim = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.6, ease: "easeOut" },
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

const Login = () => {
  const navigate = useNavigate();
  const { toggleTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  console.log("Login Page");
  // const handleSubmit = async (e) => {
  //   e.preventDefault();

  //   const countryCode = e.target.countryCode.value;
  //   const mobileNumber = e.target.mobile.value;
  //   const fullNumber = `${countryCode} ${mobileNumber}`;

  //   try {
  //     const response = await api.post("/login/check", {
  //       countryCode,
  //       mobileNumber,
  //     });

  //     // assuming backend returns { success: true }
  //     if (response.data.success) {
  //       localStorage.setItem("number", fullNumber);

  //       toast.success("OTP sent successfully 📩" + response.data.otp);

  //       // small delay so toast is visible
  //       setTimeout(() => {
  //         navigate("/otp");
  //       }, 800);
  //     } else {
  //       toast.error(response.data.message || "Failed to send OTP");
  //     }
  //   } catch (error) {
  //     toast.error(
  //       error.response?.data?.message || "Server error. Try again later"
  //     );
  //   }
  // };
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const countryCode = e.target.countryCode.value;
    const mobileNumber = e.target.mobile.value;
    // const fullNumber = `${countryCode} ${mobileNumber}`;

    let toastId;

    try {
      setLoading(true);

      // 🔄 SHOW LOADING TOAST
      toastId = toast.loading("Sending OTP...");

      const response = await api.post("/login/check", {
        countryCode,
        mobileNumber,
      });

      if (response.data.success) {
        sessionStorage.setItem("number", mobileNumber);
        sessionStorage.setItem("code", countryCode);

        // ✅ UPDATE TO SUCCESS TOAST
        toast.update(toastId, {
          render: "OTP sent successfully 📩 " + response.data.otp,
          type: "success",
          isLoading: false,
          autoClose: 3000,
        });

        setTimeout(() => navigate("/otp"), 800);
      } else {
        toast.update(toastId, {
          render: response.data.message || "Failed to send OTP",
          type: "error",
          isLoading: false,
          autoClose: 3000,
        });
      }
    } catch (error) {
      // ❌ UPDATE TO ERROR TOAST
      if (error.response?.status !== 401) {
        toast.error("");
      }
      toast.update(toastId, {
        render:
          error.response?.data?.message || "Server error. Try again later",
        type: "error",
        isLoading: false,
        autoClose: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        background: `radial-gradient(
    circle at top,
    #1f3c88 0%,
    #0a1230 45%,
    #050b1e 100%
  )`,
      }}
    >
      {/* MOBILE TOP BAR */}
      {/* MOBILE TOP BAR (ONLY FOR SMALL SCREENS) */}

      <TopBar />
      <div className="login-wrapper">
        {/* 🔁 SHARED CARD (ONLY ONE layoutId) */}
        <motion.div
          className="login-card"
          layoutId="auth-card"
          variants={container}
          initial="hidden"
          animate="visible"
          exit={{ opacity: 0, y: -20 }}
        >
          {/* Theme Toggle */}
          {/* <motion.button
            className="theme-toggle"
            onClick={toggleTheme}
            whileTap={{ scale: 0.9 }}
          >
            🌗
          </motion.button> */}

          {/* Left Section */}
          <motion.div
            className="login-left"
            variants={leftAnim}
            initial="hidden"
            animate="visible"
          >
            {/* <div className="chat-graphic">
            <span className="bubble blue"></span>
            <span className="bubble pink"></span>
          </div> */}
            <div className="chat-graphic">
              <ChatLogo size={240} marginTop={"-57px"} />
            </div>
          </motion.div>

          {/* Right Section */}
          <div className="login-right">
            <h1>Welcome to RealChat</h1>
            <p className="subtitle">Chat instantly, anytime & anywhere.</p>

            <motion.form
              onSubmit={handleSubmit}
              className="login-form"
              variants={formAnim}
              initial="hidden"
              animate="visible"
            >
              <motion.label variants={itemAnim}>Mobile Number</motion.label>

              <motion.div className="input-group" variants={itemAnim}>
                <select name="countryCode" className="input-select">
                  <option value="+91">+91</option>
                  <option value="+1">+1</option>
                  <option value="+44">+44</option>
                </select>

                <input
                  type="tel"
                  name="mobile"
                  placeholder="Enter your mobile number"
                  required
                />
              </motion.div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                variants={itemAnim}
              >
                Send OTP
              </motion.button>

              <motion.p className="info" variants={itemAnim}>
                A One-Time Password (OTP) will be sent to verify your number.
              </motion.p>
            </motion.form>

            <motion.div
              className="features"
              variants={formAnim}
              initial="hidden"
              animate="visible"
            >
              <motion.span variants={itemAnim}>🔒 Secure</motion.span>
              <motion.span variants={itemAnim}>⚡ Fast</motion.span>
              <motion.span variants={itemAnim}>💬 Reliable</motion.span>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
