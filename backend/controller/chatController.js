import { db } from "../server.js";
import { decryptMobile } from "../utils/mobileCrypto.js";

/* =========================
   GET USER CONTACTS
========================= */

export const getUserContacts = async (req, res) => {
  const userId = req.userId;

  try {
    //   const [rows] = await db.query(
    //     `
    // SELECT
    //   uc.contact_userId AS userId,
    //   uc.contact_name AS name,
    //   u.mobile_no,
    //   u.profile_pic,

    //   COUNT(m_unread.message_id) AS unread,
    //   MAX(m_all.created_at) AS lastMessageAt

    // FROM user_contacts uc
    // JOIN users u ON u.userId = uc.contact_userId

    // JOIN chat_participants cp1
    //   ON cp1.userId = uc.userId
    // JOIN chat_participants cp2
    //   ON cp2.userId = uc.contact_userId
    //  AND cp1.chat_id = cp2.chat_id

    // LEFT JOIN messages m_unread
    //   ON m_unread.chat_id = cp1.chat_id
    //  AND m_unread.sender_id != ?
    //  AND m_unread.created_at >
    //    IFNULL(
    //      (SELECT last_read_at
    //       FROM chat_reads
    //       WHERE chat_id = cp1.chat_id AND user_id = ?),
    //      '1970-01-01'
    //    )

    // LEFT JOIN messages m_all
    //   ON m_all.chat_id = cp1.chat_id

    // WHERE uc.userId = ?
    // GROUP BY uc.contact_userId
    // ORDER BY lastMessageAt DESC
    // `,
    //     [userId, userId, userId],
    //   );
    const [rows] = await db.query(
      `SELECT 
  uc.contact_userId AS userId,
  uc.contact_name AS name,
  u.mobile_no,
  u.profile_pic,
  cp1.chat_id as chatId,
  (
    SELECT COUNT(*)
    FROM messages m
    WHERE m.chat_id = cp1.chat_id
      AND m.sender_id != ?
      AND m.created_at >
        COALESCE(
          (
            SELECT COALESCE(last_read_at, '1970-01-01')
            FROM chat_reads
            WHERE chat_id = cp1.chat_id
              AND user_id = ?
          ),
          '1970-01-01'
        )
  ) AS unread,

  (
    SELECT MAX(m2.created_at)
    FROM messages m2
    WHERE m2.chat_id = cp1.chat_id
  ) AS lastMessageAt

FROM user_contacts uc
JOIN users u ON u.userId = uc.contact_userId

JOIN chat_participants cp1
  ON cp1.userId = uc.userId

JOIN chat_participants cp2
  ON cp2.userId = uc.contact_userId
 AND cp1.chat_id = cp2.chat_id

WHERE uc.userId = ?

ORDER BY lastMessageAt DESC;

`,
      [userId, userId, userId],
    );
    res.json(
      rows.map((c) => ({
        userId: c.userId,
        name: c.name,
        number: c.mobile_no ? decryptMobile(c.mobile_no) : "",
        profile_pic: c.profile_pic,
        online: false,
        unread: Number(c.unread),
        lastMessageAt: c.lastMessageAt,
        chatId: c.chatId,
      })),
    );
  } catch (err) {
    console.error("❌ Contacts error:", err);
    res.status(500).json({ message: "Failed to load contacts" });
  }
};
export const getUnreadMessages = async (req, res) => {
  const userId = req.userId;
  const { chatId } = req.params;

  try {
    const [messages] = await db.query(
      `
      SELECT 
        message_id,
        message
      FROM messages
      WHERE chat_id = ?
        AND sender_id != ?
        AND created_at >
          COALESCE(
            (
              SELECT last_read_at
              FROM chat_reads
              WHERE chat_id = ?
                AND user_id = ?
            ),
            '1970-01-01'
          )
      ORDER BY created_at ASC
      `,
      [chatId, userId, chatId, userId],
    );

    res.json(messages);
  } catch (err) {
    console.error("Unread fetch error:", err);
    res.status(500).json({ message: "Failed to fetch unread messages" });
  }
};
/* =========================
   CREATE OR GET CHAT
========================= */
export const createOrGetChat = async (req, res) => {
  const { senderId, receiverId } = req.body;

  if (!senderId || !receiverId) {
    return res.status(400).json({ message: "Invalid users" });
  }

  const chatKey =
    senderId < receiverId
      ? `chat_${senderId}_${receiverId}`
      : `chat_${receiverId}_${senderId}`;

  try {
    // ✅ FIX 1: correct PK column
    const [existing] = await db.query(
      `SELECT chat_id FROM chats WHERE chat_key = ?`,
      [chatKey],
    );

    if (existing.length > 0) {
      return res.json({ chatId: existing[0].chat_id });
    }

    // ✅ FIX 2: insert into correct table
    const [chat] = await db.query(`INSERT INTO chats (chat_key) VALUES (?)`, [
      chatKey,
    ]);

    const chatId = chat.insertId;

    // ✅ FIX 3: correct column name = userId
    await db.query(
      `
      INSERT INTO chat_participants (chat_id, userId)
      VALUES (?, ?), (?, ?)
      `,
      [chatId, senderId, chatId, receiverId],
    );

    res.status(201).json({ chatId });
  } catch (err) {
    console.error("❌ Chat error:", err);
    res.status(500).json({ message: "Chat failed" });
  }
};

//   const userId = req.userId;
//   const { chatId } = req.params;

//   await db.query(
//     `
//     INSERT INTO chat_reads (chat_id, user_id, last_read_at)
//     VALUES (?, ?, NOW())
//     ON DUPLICATE KEY UPDATE last_read_at = NOW()
//     `,
//     [chatId, userId],
//   );

//   res.json({ success: true });
// };
export const markChatRead = async (req, res) => {
  const userId = req.userId;
  const { chatId } = req.params;
  const io = req.app.get("io");
  try {
    await db.query(
      `
  INSERT INTO chat_reads (chat_id, user_id, last_read_at)
  VALUES (?, ?, NOW())
  ON DUPLICATE KEY UPDATE last_read_at = NOW()
  `,
      [chatId, userId],
    );

    // 1️⃣ Update messages to seen
    await db.query(
      `
      UPDATE messages
      SET status = 'seen'
      WHERE chat_id = ?
        AND receiver_id = ?
        AND status != 'seen'
      `,
      [chatId, userId],
    );

    const [rows] = await db.query(
      `
      SELECT message_id, sender_id
      FROM messages
      WHERE chat_id = ?
        AND receiver_id = ?
        AND status = 'seen'
      `,
      [chatId, userId],
    );

    // 3️⃣ Emit update to sender room (NO PREFIX)
    rows.forEach((row) => {
      io.to(row.sender_id).emit("message-status-update", {
        messageId: row.message_id,
        status: "seen",
      });
    });

    res.json({ success: true });
  } catch (err) {
    console.error("Seen update error:", err);
    res.status(500).json({ message: "Failed to update seen status" });
  }
};

/* =========================
   GET CHAT MESSAGES
========================= */
// export const getChatMessages = async (req, res) => {
//   const { chatId } = req.params;

//   const [messages] = await db.query(
//     `
//     SELECT
//       message_id,
//       chat_id,
//       sender_id,
//       receiver_id,
//       message,
//       message_type,
//       no_forward,
//       file_path,
//       is_read,
//       status,
//       created_at
//     FROM messages
//     WHERE chat_id = ?
//     ORDER BY created_at ASC
//     `,
//     [chatId],
//   );

//   res.json(messages);
// };
export const getChatMessages = async (req, res) => {
  try {
    const { chatId } = req.params;

    // pagination params
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const [messages] = await db.query(
      `
      SELECT 
        message_id,
        chat_id,
        sender_id,
        receiver_id,
        message,
        message_type,
        no_forward,
        file_path,
        is_read,
        status,
        created_at
      FROM messages
      WHERE chat_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
      `,
      [chatId, limit, offset],
    );

    // reverse → oldest to newest (important for UI)
    res.json(messages.reverse());
  } catch (error) {
    console.error("Get Messages Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
