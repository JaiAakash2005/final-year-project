// export default router;
import express from "express";
import {
  createOrGetChat,
  getChatMessages,
  getUserContacts,
  markChatRead,
  getUnreadMessages,
} from "../controller/chatController.js";
import { userAuth } from "../controller/authController.js";
import { decryptMobile } from "../utils/mobileCrypto.js";
import { db } from "../server.js";
const router = express.Router();

router.get("/contacts/:userId", userAuth, getUserContacts);
router.post("/chat", userAuth, createOrGetChat);
router.get("/chat/:chatId", userAuth, getChatMessages);
router.post("/chat/:chatId/read", userAuth, markChatRead);
router.get("/chat/:chatId/unread", userAuth, getUnreadMessages);
router.get("/users/profile/:contactUserId", userAuth, async (req, res) => {
  try {
    const contactUserId = req.params.contactUserId;
    const userId = req.userId; // logged-in user

    console.log("🟣 PROFILE API HIT");
    console.log("   Logged-in userId:", userId);
    console.log("   Contact userId:", contactUserId);

    const [rows] = await db.query(
      `
      SELECT
        u.userId AS userId,
        COALESCE(uc.contact_name, u.name) AS name,
        u.mobile_no,
        u.bio,
        u.profile_pic
      FROM users u
      LEFT JOIN user_contacts uc
        ON uc.contact_userId = u.userId
       AND uc.userId = ?
      WHERE u.userId = ?
      `,
      [userId, contactUserId],
    );

    if (!rows.length) {
      return res.status(404).json({ message: "User not found" });
    }
    // console.log("🟣 PROFILE QUERY RESULT:", rows);
    const user = rows[0];
    res.json({
      ...user,
      mobile_no: decryptMobile(user.mobile_no),
    });
  } catch (err) {
    console.error("Profile fetch error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.put("/update-name", async (req, res) => {
  try {
    const { userId, contactUserId, savedName } = req.body;

    await db.query(
      `
      UPDATE user_contacts
      SET contact_name = ?
      WHERE userId = ? AND contact_userId = ?
      `,
      [savedName, userId, contactUserId],
    );

    res.json({ success: true });
  } catch (err) {
    console.error("Update contact name error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
