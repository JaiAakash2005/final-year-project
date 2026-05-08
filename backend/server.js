import express from "express";
import sql from "mysql2";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import { router as authRoutes } from "./routes/authRoutes.js";
import { router as userRoutes } from "./routes/userRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import groupRoutes from "./routes/groupRoutes.js";
import aiRouter from "./controller/aiController.js";
import path from "path";
import uploadRoutes from "./routes/upload.routes.js";

dotenv.config();

const app = express();

/* ======================= MIDDLEWARE ======================= */
app.use(cookieParser());
// app.use(
//   cors({
//     origin: "http://localhost:5173",
//     credentials: true,
//   }),
// );
app.use(cors());

app.use("/api", groupRoutes);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ======================= DATABASE ======================= */
export const db = sql
  .createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DATABASE,
  })
  .promise();

/* ======================= ROUTES ======================= */
app.use(userRoutes);
app.use(authRoutes);
app.use("/api", chatRoutes);
app.use(aiRouter);
// app.use("/api", groupRoutes);
app.use("/users", express.static(path.join(process.cwd(), "public/users")));
app.use("/uploads", express.static(path.join(process.cwd(), "public/uploads")));
app.use("/api", uploadRoutes);
app.put("/api/contacts/update-name", async (req, res) => {
  try {
    const { userId, contactUserId, savedName } = req.body;

    if (!userId || !contactUserId || !savedName) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    const [result] = await db.query(
      `UPDATE user_contacts 
       SET contact_name = ? 
       WHERE userId = ? AND contact_userId = ?`,
      [savedName, userId, contactUserId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Contact name updated successfully",
    });
  } catch (error) {
    console.error("Update Contact Name Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});
/* ======================= SOCKET ======================= */
const server = http.createServer(app);
export const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    credentials: true,
  },
});
app.set("io", io);

const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  socket.on("join", ({ userId }) => {
    onlineUsers.set(userId, socket.id);
    io.emit("online-users", Array.from(onlineUsers.keys()));
    socket.join(String(userId));
  });

  socket.on("join-chat", ({ chatId }) => {
    if (!chatId) return;
    socket.join(chatId);
    console.log(`Socket ${socket.id} joined chat ${chatId}`);
  });
  /* =====================================================
     🔹 NEW: JOIN GROUP ROOM (UUID-based)
     room => group_<group_key>
  ===================================================== */
  socket.on("join-group", async ({ groupKey, userId }) => {
    try {
      if (!groupKey || !userId) return;

      const [[group]] = await db.query(
        `
        SELECT g.group_id
        FROM groupes g
        JOIN group_members gm ON gm.group_id = g.group_id
        WHERE g.group_key = ? AND gm.userId = ?
        `,
        [groupKey, userId],
      );

      if (!group) return;

      socket.join(`group_${groupKey}`);
      console.log(`User ${userId} joined group_${groupKey}`);
    } catch (err) {
      console.error("join-group error:", err);
    }
  });

  /* =====================================================
     🔹 NEW: SEND GROUP MESSAGE (UUID-based)
  ===================================================== */
  socket.on("send-group-message", async (data) => {
    const {
      groupKey,
      senderId,
      message = null,
      messageType = "text",
      filePath = null,
      no_forward,
      reply_to = null,
    } = data;

    // 1️⃣ find group
    const [[group]] = await db.query(
      "SELECT group_id FROM groupes WHERE group_key = ?",
      [groupKey],
    );
    if (!group) return;

    const groupId = group.group_id;

    // 2️⃣ insert message
    const [result] = await db.query(
      `
    INSERT INTO group_messages
    (group_id, sender_id, message, file_path, message_type, no_forward, reply_to_message_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
      [
        groupId,
        senderId,
        messageType === "text" ? message : null,
        messageType !== "text" ? filePath : null,
        messageType,
        no_forward ? 1 : 0,
        reply_to,
      ],
    );

    // 3️⃣ emit to group
    io.to(`group_${groupKey}`).emit("receive-group-message", {
      message_id: result.insertId,
      groupKey,
      sender_id: senderId,
      message,
      message_type: messageType,
      file_path: filePath,
      no_forward: no_forward ? 1 : 0,
      reply_to,
      created_at: new Date(),
    });
    const [rows] = await db.query(
      `
    SELECT userId
    FROM group_members
    WHERE group_id = ?
    `,
      [groupId],
    );

    rows.forEach((row) => {
      io.to(`user_${row.userId}`).emit("chat-updated");
    });
  });

  socket.on("send-message", async (data) => {
    const {
      chatId,
      senderId,
      receiverId,
      message = null,
      messageType = "text",
      filePath = null,
      no_forward,
      reply_to,
    } = data;

    const [result] = await db.query(
      "CALL sp_send_message(?, ?, ?, ?, ?, ?, ?, ?)",
      [
        chatId,
        senderId,
        receiverId,
        message,
        messageType,
        filePath,
        no_forward ? 1 : 0,
        reply_to || null,
      ],
    );

    const messageId = result[0][0].message_id;

    io.to(chatId).emit("receive-message", {
      message_id: messageId,
      chat_id: chatId,
      sender_id: senderId,
      receiver_id: receiverId,
      message,
      message_type: messageType,
      file_path: filePath,
      no_forward: no_forward ? 1 : 0,
      reply_to,
      created_at: new Date(),
      status: "sent",
    });

    io.to(String(receiverId)).emit("chat-updated");
    io.to(String(senderId)).emit("chat-updated");
  });

  socket.on("message-delivered", async ({ messageId }) => {
    try {
      await db.query(
        "UPDATE messages SET status = 'delivered' WHERE message_id = ?",
        [messageId],
      );

      // Get sender to notify only them
      const [[row]] = await db.query(
        "SELECT sender_id FROM messages WHERE message_id = ?",
        [messageId],
      );

      if (row) {
        io.to(row.sender_id).emit("message-status-update", {
          messageId,
          status: "delivered",
        });
      }
    } catch (err) {
      console.error("Delivery update error:", err);
    }
  });

  socket.on("forward-message", async (data) => {
    const {
      senderId,
      targets,
      message = null,
      messageType = "text",
      filePath = null,
      no_forward = 0,
      reply_to = null,
    } = data;

    if (no_forward === 1) return;

    for (const target of targets) {
      /* ========= USER ========= */
      if (!target.type || target.type === "user") {
        const receiverId = target.receiverId;
        if (!receiverId) continue;

        const a = Math.min(senderId, receiverId);
        const b = Math.max(senderId, receiverId);
        const chatKey = `chat_${a}_${b}`;

        let chatId;
        const [[existingChat]] = await db.query(
          `SELECT chat_id FROM chats WHERE chat_key = ?`,
          [chatKey],
        );

        if (existingChat) {
          chatId = existingChat.chat_id;
        } else {
          const [result] = await db.query(
            `INSERT INTO chats (chat_key, created_at) VALUES (?, NOW())`,
            [chatKey],
          );
          chatId = result.insertId;
        }

        const [result] = await db.query(
          "CALL sp_send_message(?, ?, ?, ?, ?, ?, ?, ?)",
          [
            chatId,
            senderId,
            receiverId,
            messageType === "text" ? message : null,
            messageType,
            messageType !== "text" ? filePath : null,
            0,
            reply_to,
          ],
        );

        const messageId = result[0][0].message_id;

        io.to(chatId).emit("receive-message", {
          message_id: messageId, // 🔥 REQUIRED
          chat_id: chatId,
          sender_id: senderId,
          receiver_id: receiverId,
          message,
          message_type: messageType,
          file_path: filePath,
          no_forward: 0,
          forwarded: true,
          reply_to,
          status: "sent", // 🔥 important
          created_at: new Date(),
        });
      }

      /* ========= GROUP ========= */
      if (target.type === "group") {
        const { groupKey } = target;
        if (!groupKey) continue;

        const [[group]] = await db.query(
          `
        SELECT g.group_id
        FROM groupes g
        JOIN group_members gm ON gm.group_id = g.group_id
        WHERE g.group_key = ? AND gm.userId = ?
        `,
          [groupKey, senderId],
        );
        if (!group) continue;

        const groupId = group.group_id;

        const [result] = await db.query(
          `
        INSERT INTO group_messages
        (group_id, sender_id, message, file_path, message_type, no_forward, reply_to_message_id)
        VALUES (?, ?, ?, ?, ?, 0, ?)
        `,
          [
            groupId,
            senderId,
            messageType === "text" ? message : null,
            messageType !== "text" ? filePath : null,
            messageType,
            reply_to,
          ],
        );

        io.to(`group_${groupKey}`).emit("receive-group-message", {
          message_id: result.insertId,
          groupKey,
          sender_id: senderId,
          message,
          message_type: messageType,
          file_path: filePath,
          forwarded: true,
          reply_to,
          created_at: new Date(),
        });
      }
    }
  });
  socket.on("message-seen", async ({ chatId, userId }) => {
    try {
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

      // notify original sender
      const [rows] = await db.query(
        `
      SELECT DISTINCT sender_id
      FROM messages
      WHERE chat_id = ?
      AND receiver_id = ?
      `,
        [chatId, userId],
      );

      rows.forEach((row) => {
        io.to(row.sender_id).emit("message-status-update", {
          chatId,
          status: "seen",
        });
      });
    } catch (err) {
      console.error("Seen update error:", err);
    }
  });
  socket.on("typing", ({ chatId, userId }) => {
    socket.to(chatId).emit("typing", { chatId, userId });
  });

  socket.on("stop-typing", ({ chatId, userId }) => {
    socket.to(chatId).emit("stop-typing", { chatId, userId });
  });

  socket.on("disconnect", () => {
    for (let [uid, sid] of onlineUsers.entries()) {
      if (sid === socket.id) onlineUsers.delete(uid);
    }
    io.emit("online-users", Array.from(onlineUsers.keys()));
  });
});

server.listen(3000, "0.0.0.0", () => console.log("🚀 Server running on 3000"));
