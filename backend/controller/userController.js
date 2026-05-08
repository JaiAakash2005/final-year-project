import { hashMobile } from "../utils/mobileCrypto.js";
import { callSP } from "../procedure/dynamicProc.js";
import multer from "multer";
import sharp from "sharp";
import { db } from "../server.js";
import { decryptMobile } from "../utils/mobileCrypto.js";
import axios from "axios";
// const multerStorage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     if (!fs.existsSync("public/users")) {
//       fs.mkdirSync("public/users", { recursive: true });
//     }

//     cb(null, "public/users");
//   },
//   filename: (req, file, cb) => {
//     const ext = path.extname(file.originalname);
//     cb(null, `user-${req.userId}-${Date.now()}${ext}`);
//   },
// });
const multerStorage = multer.memoryStorage();
const multerFilter = (req, file, cb) => {
  console.log("MULTER FILE RECEIVED:", file);
  if (file.mimetype.startsWith("image")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed!"), false);
  }
};

export const uploadUserPhoto = multer({
  storage: multerStorage,
  fileFilter: multerFilter,
}).single("profile_pic");
export function resizeUserPhoto(req, res, next) {
  if (!req.file) return next();
  req.file.filename = `user-${req.userId}-${Date.now()}.jpeg`;
  sharp(req.file.buffer)
    .resize(500, 500)
    .toFormat("jpeg")
    .jpeg({ quality: 90 })
    .toFile(`public/users/${req.file.filename}`);
  next();
}

export const getMyProfile = async (req, res) => {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const [[user]] = await db.query(
      `
      SELECT 
        userId,
        name,
        profile_pic,
        mobile_no,
        bio,
        gender
      FROM users
      WHERE userId = ?
      `,
      [userId],
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      name: user.name,
      profile_pic: user.profile_pic,
      bio: user.bio,
      gender: user.gender,
      mobile_no: decryptMobile(user.mobile_no) || " ",
    });
  } catch (err) {
    console.error("❌ Fetch profile error:", err);
    res.status(500).json({ message: "Failed to load profile" });
  }
};

export async function updateProfile(req, res) {
  try {
    const { name, gender, bio } = req.body || {};
    console.log("REQ FILE:", req.file);
    console.log("REQ BODY:", req.body);

    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }
    const profilePicPath = req.file ? `/users/${req.file.filename}` : null;

    const rows = await callSP("UPDATE_PROFILE", [
      name,
      gender,
      bio,
      // profile_pic ? profile_pic.buffer : null,
      profilePicPath,
      userId,
    ]);

    const output = rows?.[0]?.[0];

    return res.status(output.status).json({
      success: output.status === 200,
      message: output.message,
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
}

export async function checkContact(req, res) {
  try {
    const { mobileNumber } = req.body;

    if (!mobileNumber) {
      return res.status(400).json({
        success: false,
        message: "Mobile number is required",
      });
    }

    const mobileHash = hashMobile(mobileNumber);

    const rows = await callSP("check_contact", [mobileHash]);

    // ✅ CORRECT SP RESULT PARSING
    const data = rows?.[0]?.[0];
    console.log("RAW SP rows:", JSON.stringify(rows, null, 2));
    console.log("check_contact SP data:", data);

    if (!data || data.status !== 200) {
      return res.json({
        success: true,
        exists: false,
        message: data?.message || "User not on the app",
      });
    }

    return res.json({
      success: true,
      exists: true,
      userId: data.userId,
    });
  } catch (err) {
    console.error("checkContact error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function addContact(req, res) {
  try {
    const { contactUserId, contactName } = req.body;
    const userId = req.userId;

    if (!contactUserId || !contactName) {
      return res.status(400).json({
        success: false,
        message: "contactUserId and contactName are required",
      });
    }

    const response = await callSP("add_contact", [
      userId,
      contactUserId,
      contactName,
    ]);

    // ✅ CORRECT SP RESULT PARSING
    const result = response?.[0]?.[0];

    console.log("add_contact SP result:", result);

    if (!result || result.status !== 200) {
      return res.status(400).json({
        success: false,
        message: result?.message || "Failed to add contact",
      });
    }

    return res.json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    console.error("addContact error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}
const FAST2SMS_API_KEY =
  "J4S6nub0X95PkCrZQ73vHiLWIjUcAxeRaKDOwloyNMGVpstqfYHROheSYA4iGsUgXNcWwlEqK827Fa0t";
export async function inviteContact(req, res) {
  const { mobileNumber } = req.body;

  try {
    const inviteMessage = `Join ChatApp 🚀\nDownload now: https://localhost:5173`;

    const response = await axios.get("https://www.fast2sms.com/dev/bulkV2", {
      params: {
        authorization: FAST2SMS_API_KEY,
        route: "q",
        message: inviteMessage,
        numbers: mobileNumber,
      },
    });

    return res.json({
      success: true,
      message: "Invite sent successfully",
      data: response.data,
    });
  } catch (error) {
    console.error("Fast2SMS Error:", error.response?.data || error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to send invite",
    });
  }
}
//6c757c4a9d4efedabeecabd1:6220dbc5b54a76715fbac4738f65e2a1:def0b0eb838d857658ce
