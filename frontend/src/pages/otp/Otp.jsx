import "./Otp.css";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";
import { useNavigate } from "react-router-dom";
import api from "../../components/ApiHandler";
import { toast } from "react-toastify";
import ChatLogo from "../../components/ChatLogo";
import TopBar from "../../components/TopBar";

const OTP_LENGTH = 6;
const RESEND_TIME = 30;

/* Animations */
const container = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const otpContainer = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08 },
  },
};

const otpItem = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

const errorAnim = {
  hidden: { x: 0 },
  visible: {
    x: [0, -6, 6, -4, 4, 0],
    transition: { duration: 0.3 },
  },
};

const Otp = () => {
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const [timer, setTimer] = useState(RESEND_TIME);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* Timer */
  useEffect(() => {
    if (timer === 0) return;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  /* Input handlers */
  const handleChange = (value, index) => {
    if (!/^\d?$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < OTP_LENGTH - 1) {
      document.getElementById(`otp-${index + 1}`).focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`).focus();
    }
  };

  /* Submit OTP */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const code = otp.join("");

    if (code.length < OTP_LENGTH) {
      setError("Please enter complete OTP");
      return;
    }

    const mobileNumber = sessionStorage.getItem("number");
    const countryCode = sessionStorage.getItem("code");

    if (!mobileNumber || !countryCode) {
      navigate("/");
      return;
    }

    let toastId;

    try {
      setLoading(true);
      setError("");

      toastId = toast.loading("Verifying OTP...");

      const response = await api.post("/login/verify", {
        mobileNumber,
        countryCode,
        otp: code, // ✅ correct key
      });

      if (!response.data?.success || !response.data?.token) {
        throw new Error(response.data?.message || "OTP verification failed");
      }

      // ✅ SUCCESS PATH ONLY
      // sessionStorage.setItem("token", response.data.token);
      // localStorage.setItem("user", Number(response.data.userId));
      localStorage.setItem("token", response.guid); // GUID
      localStorage.setItem("user", JSON.stringify({ userId: response.userId }));

      sessionStorage.removeItem("number");
      sessionStorage.removeItem("code");

      toast.update(toastId, {
        render: "OTP Verified ✅",
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });
      const data = response.data;

      localStorage.setItem(
        "user",
        JSON.stringify({
          userId: data.userId,
          token: data.token, // 🔥 MUST exist
        }),
      );

      if (response.data.isNewUser) {
        navigate("/profile"); // New user → complete profile
      } else {
        navigate("/chat"); // Existing user → go to chat
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Server error";

      toast.update(toastId, {
        render: msg,
        type: "error",
        isLoading: false,
        autoClose: 3000,
      });

      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  /* Resend OTP */
  const handleResend = async () => {
    if (timer > 0 || loading) return;

    const mobileNumber = sessionStorage.getItem("number");
    const countryCode = sessionStorage.getItem("code");

    if (!mobileNumber || !countryCode) {
      toast.error("Please login again");
      navigate("/", { replace: true });
      return;
    }

    let toastId;

    try {
      setLoading(true);
      setError("");

      // 🔄 Loading toast
      toastId = toast.loading("Resending OTP...");

      const response = await api.post("/resend-otp", {
        mobileNumber,
        countryCode,
      });

      if (response.data.success) {
        // Reset OTP UI
        setOtp(Array(OTP_LENGTH).fill(""));
        setTimer(RESEND_TIME);

        document.getElementById("otp-0")?.focus();

        toast.update(toastId, {
          render: "OTP resent successfully 📩" + response.data.otp,
          type: "success",
          isLoading: false,
          autoClose: 3000,
        });
      } else {
        toast.update(toastId, {
          render: response.data.message || "Unable to resend OTP",
          type: "error",
          isLoading: false,
          autoClose: 3000,
        });
      }
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error("RESEND OTP ERROR:", err.response?.data || err.message);
      }

      toast.update(toastId, {
        render: err.response?.data?.message || "Server error. Try again later",
        type: "error",
        isLoading: false,
        autoClose: 3000,
      });
    } finally {
      setLoading(false);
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
        >
          {/* <motion.button
            className="theme-toggle"
            // onClick={toggleTheme}
            whileTap={{ scale: 0.9 }}
          >
            🌗
          </motion.button> */}

          <div className="login-left">
            {/* <div className="chat-graphic">
            <span className="bubble blue"></span>
            <span className="bubble pink"></span>
          </div> */}
            <div className="chat-graphic">
              <ChatLogo size={240} marginTop={"-57px"} />
            </div>
          </div>

          <div className="login-right">
            <h1>Verify OTP</h1>
            <p className="subtitle">
              Enter the 6-digit code sent to your mobile
            </p>

            <form onSubmit={handleSubmit} className="otp-form">
              <motion.div
                className="otp-inputs"
                variants={otpContainer}
                initial="hidden"
                animate="visible"
              >
                {otp.map((digit, i) => (
                  <motion.input
                    key={i}
                    id={`otp-${i}`}
                    variants={otpItem}
                    type="text"
                    inputMode="numeric"
                    maxLength="1"
                    value={digit}
                    onChange={(e) => handleChange(e.target.value, i)}
                    onKeyDown={(e) => handleKeyDown(e, i)}
                  />
                ))}
              </motion.div>

              {error && (
                <motion.p
                  className="otp-error"
                  variants={errorAnim}
                  initial="hidden"
                  animate="visible"
                >
                  {error}
                </motion.p>
              )}

              <motion.button
                type="submit"
                className="verify-btn"
                disabled={loading}
                whileTap={{ scale: loading ? 1 : 0.97 }}
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </motion.button>

              <p className="info">
                {timer > 0 ? (
                  <>
                    Resend OTP in <b>{timer}s</b>
                  </>
                ) : (
                  <span onClick={handleResend}>Resend OTP</span>
                )}
              </p>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Otp;
