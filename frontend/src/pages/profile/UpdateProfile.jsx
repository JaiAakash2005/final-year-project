import "../otp/Otp.css";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";
import api from "../../components/ApiHandler";
import { toast } from "react-toastify";
import ChatLogo from "../../components/ChatLogo";
import { useNavigate } from "react-router-dom";
import TopBar from "../../components/TopBar";
import { useLocation } from "react-router-dom";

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
    transition: { staggerChildren: 0.08 },
  },
};

const itemAnim = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

const UpdateProfile = () => {
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  console.log("🔍 location.state:", location.state);
  const [profile, setProfile] = useState({
    name: "",
    gender: "",
    bio: "",
    profilePic: null,
    preview: "",
  });

  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const existingProfile = location.state;

    if (!existingProfile) return;

    setProfile((prev) => ({
      ...prev,
      name: existingProfile.name || "",
      gender: existingProfile.gender
        ? existingProfile.gender.toLowerCase()
        : "",
      bio: existingProfile.bio || "",
      preview: existingProfile.profile_pic
        ? `http://localhost:3000${existingProfile.profile_pic}`
        : "",
    }));
  }, [location.state]);

  const handleChange = (e) => {
    setProfile((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);

    setProfile((prev) => ({
      ...prev,
      profilePic: file,
      preview: previewUrl,
    }));
  };

  // 🧹 cleanup preview URL
  useEffect(() => {
    return () => {
      if (profile.preview) {
        URL.revokeObjectURL(profile.preview);
      }
    };
  }, [profile.preview]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("Session expired. Please login again.");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("name", profile.name);
      formData.append("gender", profile.gender);
      formData.append("bio", profile.bio);
      console.log("profilePic:", profile.profilePic);

      if (profile.profilePic) {
        formData.append("profile_pic", profile.profilePic);
      }

      const response = await api.post("/profile", formData);

      if (response.data.success) {
        toast.success("Profile updated successfully ✅");
        navigate("/chat");
      } else {
        toast.error(response.data.message || "Update failed");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Server error");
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
          {/* Theme Toggle */}
          <motion.button
            className="theme-toggle"
            onClick={toggleTheme}
            whileTap={{ scale: 0.9 }}
          >
            🌗
          </motion.button>

          {/* Left */}
          <div className="login-left">
            {/* <div className="chat-graphic">
            <span className="bubble blue"></span>
            <span className="bubble pink"></span>
          </div> */}
            <div className="chat-graphic">
              <ChatLogo size={240} marginTop={"-57px"} />
            </div>
          </div>

          {/* Right */}
          <div className="login-right">
            <h1>Update Profile</h1>
            <p className="subtitle">Tell others a little about yourself</p>

            <motion.form
              onSubmit={handleSubmit}
              className="otp-form"
              variants={formAnim}
              initial="hidden"
              animate="visible"
            >
              {/* Profile Pic */}
              <motion.div variants={itemAnim} className="profile-pic">
                <label htmlFor="profilePic">
                  <img
                    src={profile.preview || "https://via.placeholder.com/120"}
                    alt="profile"
                  />
                  <span>Change</span>
                </label>
                <input
                  type="file"
                  id="profilePic"
                  accept="image/*"
                  hidden
                  onChange={handleImage}
                />
              </motion.div>

              {/* Name */}
              <motion.input
                variants={itemAnim}
                type="text"
                name="name"
                placeholder="Full Name"
                value={profile.name}
                onChange={handleChange}
                required
              />

              {/* Gender */}
              <motion.select
                variants={itemAnim}
                name="gender"
                value={profile.gender}
                onChange={handleChange}
                required
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </motion.select>

              {/* Bio */}
              <motion.textarea
                variants={itemAnim}
                name="bio"
                placeholder="Bio (max 120 chars)"
                maxLength="120"
                value={profile.bio}
                onChange={handleChange}
              />

              <motion.button
                type="submit"
                className="verify-btn"
                disabled={loading}
                whileTap={{ scale: loading ? 1 : 0.97 }}
              >
                {loading ? "Saving..." : "Save Profile"}
              </motion.button>
            </motion.form>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default UpdateProfile;
