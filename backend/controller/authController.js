import { encryptMobile, hashMobile } from "../utils/mobileCrypto.js";
import { sendToken } from "../utils/sendToken.js";
import { callSP } from "../procedure/dynamicProc.js";

import axios from "axios";
const FAST2SMS_API_KEY =
  "J4S6nub0X95PkCrZQ73vHiLWIjUcAxeRaKDOwloyNMGVpstqfYHROheSYA4iGsUgXNcWwlEqK827Fa0t";
// export async function loginMiddleware(req, res) {
//   try {
//     const { mobileNumber } = req.body;

//     // ✅ Basic validation
//     if (!mobileNumber || mobileNumber.length !== 10) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid mobile number",
//       });
//     }

//     // ✅ Call Stored Procedure
//     const response = await callSP("sp_login_send_otp", [mobileNumber]);
//     const result = response[0][0];

//     console.log(result);

//     // ❌ If DB failed, stop here
//     if (result.status !== 200) {
//       return res.status(result.status).json({
//         success: false,
//         message: result.message,
//       });
//     }

//     // ✅ Send OTP via Fast2SMS
//     const otpMessage = `Your Chatwave OTP is ${result.otp}. Do not share it with anyone.`;

//     await axios.get("https://www.fast2sms.com/dev/bulkV2", {
//       params: {
//         authorization: FAST2SMS_API_KEY,
//         route: "q",
//         message: otpMessage,
//         numbers: mobileNumber,
//       },
//     });

//     // ✅ Final response (NO OTP in production)
//     return res.status(200).json({
//       success: true,
//       message: "OTP sent successfully",
//       // otp: result.otp ❌ REMOVE THIS IN PRODUCTION
//     });
//   } catch (e) {
//     console.error("Login Error:", e.response?.data || e.message);

//     return res.status(500).json({
//       success: false,
//       message: "Something went wrong",
//     });
//   }
// }
export async function loginMiddleware(req, res) {
  try {
    const { mobileNumber } = req.body;

    const response = await callSP("sp_login_send_otp", [mobileNumber]);
    const result = response[0][0];
    console.log(result);

    return res.status(result.status).json({
      success: result.status === 200,
      message: result.message,
      otp: result.otp, // ❌ remove in production
    });
  } catch (e) {
    return res.status(500).json({
      success: false,
      message: e.message,
    });
  }
}

export async function verifyUser(req, res) {
  try {
    const { mobileNumber, otp, countryCode } = req.body;

    if (!mobileNumber || !otp || !countryCode) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    const encryptedMobile = encryptMobile(mobileNumber);
    const hashedMobile = hashMobile(mobileNumber);

    const response = await callSP("sp_verify_user", [
      mobileNumber,
      countryCode,
      otp,
      encryptedMobile,
      hashedMobile,
    ]);

    const output = response?.[0]?.[0];
    console.log("OTP verify output:", output);

    if (!output || output.status === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    const sessionResponse = await callSP("create_session", [output.userId]);
    const session = sessionResponse?.[0]?.[0];

    if (!session?.session_guid) {
      return res.status(500).json({
        success: false,
        message: "Failed to create session",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: session.session_guid, // ✅ explicit
      userId: output.userId,
      isNewUser: Boolean(output.isNewUser),
    });
  } catch (e) {
    console.error("verifyUser error:", e);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
}

// export async function resendOtp(req, res) {
//   try {
//     const { mobileNumber } = req.body;

//     // ✅ Validate
//     if (!mobileNumber || mobileNumber.length !== 10) {
//       return res.status(400).json({
//         success: false,
//         message: "Valid mobile number is required",
//       });
//     }

//     // ✅ Call Stored Procedure
//     const result = await callSP("sp_resend_otp", [mobileNumber]);
//     const response = result[0][0];

//     // ❌ If DB/SP failed → stop
//     if (response.status !== 200) {
//       return res.status(response.status).json({
//         success: false,
//         message: response.message,
//       });
//     }

//     // ✅ Send OTP via Fast2SMS
//     const otpMessage = `Your ChatApp OTP is ${response.otp}. Do not share it with anyone.`;

//     await axios.get("https://www.fast2sms.com/dev/bulkV2", {
//       params: {
//         authorization: FAST2SMS_API_KEY,
//         route: "q",
//         message: otpMessage,
//         numbers: mobileNumber,
//       },
//     });

//     // ✅ Final response (NO OTP exposed)
//     return res.status(200).json({
//       success: true,
//       message: "OTP resent successfully",
//       // otp: response.otp ❌ REMOVE THIS
//     });
//   } catch (e) {
//     console.error("Resend OTP Error:", e.response?.data || e.message);

//     return res.status(500).json({
//       success: false,
//       message: "Something went wrong",
//     });
//   }
// }

export async function resendOtp(req, res) {
  try {
    const { mobileNumber } = req.body;

    if (!mobileNumber) {
      return res.status(400).json({
        success: false,
        message: "Mobile number is required",
      });
    }

    // const [result] = await db.query(`CALL sp_resend_otp(?)`, [mobileNumber]);

    // const response = result[0][0];
    const result = await callSP("sp_resend_otp", [mobileNumber]);
    const response = result[0][0];

    return res.status(response.status).json({
      success: response.status === 200,
      message: response.message,
      otp: response.otp, // ❌ remove in production
    });
  } catch (e) {
    return res.status(500).json({
      success: false,
      message: e.message,
    });
  }
}
export async function userAuth(req, res, next) {
  console.log("🔵 RAW headers:", req.headers);

  const authHeader = req.headers.authorization;
  console.log("🔵 Auth header:", authHeader);

  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : null;

  console.log("🔵 Parsed token:", token);
  // const authHeader = req.headers.authorization;
  // const token = authHeader?.startsWith("Bearer ")
  //   ? authHeader.split(" ")[1]
  //   : null;

  console.log("Auth token:", token);

  if (!token || token === "undefined") {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const decoded = await callSP("verify_session", [token]);
    const rows = decoded?.[0];

    if (!rows || rows.length === 0) {
      return res.status(401).json({
        message: "Session expired or invalid",
      });
    }

    req.userId = rows[0].userId;
    next();
  } catch (e) {
    console.error("Auth error:", e);
    return res.status(401).json({ message: "Invalid token" });
  }
}

// export async function userAuth(req, res, next) {
//   const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];

//   console.log("Cookies:", req.cookies);

//   if (!token) {
//     return res.status(401).json({ message: "Unauthorized" });
//   }

//   try {
//     const decoded = await callSP("verify_session", [token]);
//     console.log("verify_session raw:", decoded);

//     const rows = decoded?.[0]; // ✅ FIXED
//     console.log("verify_session rows:", rows);

//     if (!rows || rows.length === 0) {
//       return res.status(401).json({ message: "Session expired or invalid" });
//     }

//     req.userId = rows[0].userId; // ✅ SAFE
//     next();
//   } catch (e) {
//     console.error("Auth error:", e);
//     res.status(401).json({ message: "Invalid token" });
//   }
// }

export async function logOut(req, res) {
  try {
    const userId = req.userId;

    await callSP("delete_session", [userId]);

    res.clearCookie("session_guid");

    res.status(200).json({
      success: true,
      message: "Logged out",
    });
  } catch (err) {
    res.status(500).json({ message: "Logout failed" });
  }
}
