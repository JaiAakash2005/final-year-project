import express from "express";
import rateLimit from "express-rate-limit";
import {
  loginMiddleware,
  resendOtp,
  verifyUser,
  logOut,
} from "../controller/authController.js";

export const router = express.Router();
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    message: "Too many OTP requests. Try again later.",
  },
});

// Step 1: Send OTP (NO AUTH)
router.post("/login/check", loginMiddleware);

// Step 2: Verify OTP + create JWT (NO AUTH)
router.post("/login/verify", verifyUser);

// Step 3: Resend OTP (NO AUTH)
router.post("/resend-otp", resendOtp);

// Step 4: Create / Update Profile (JWT REQUIRED)

//Logout
router.post("/logout", logOut);
