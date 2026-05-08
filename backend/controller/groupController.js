import { v4 as uuidv4 } from "uuid";
import { io } from "../server.js";
import { db } from "../server.js";

export const createGroup = async (req, res) => {
  try {
    console.log("✅ userId:", req.userId);
    console.log("✅ body:", req.body);
    console.log("✅ files:", req.files);

    const creatorId = req.userId;

    const body = req.body || {};
    const { groupName, members } = body;

    const membersArr =
      typeof members === "string" ? JSON.parse(members) : members;

    if (
      !creatorId ||
      !groupName ||
      !Array.isArray(membersArr) ||
      membersArr.length === 0
    ) {
      return res.status(400).json({ message: "Invalid payload" });
    }

    const groupKey = uuidv4();

    const groupImage = req.files?.groupImage
      ? `/groups/${req.files.groupImage[0].originalname}`
      : null;

    const [resultSets] = await db.query("CALL sp_create_group(?, ?, ?, ?)", [
      creatorId,
      groupName,
      groupKey,
      JSON.stringify(membersArr),
    ]);

    const { groupId, groupKey: returnedKey } = resultSets[0][0];

    const allMembers = [creatorId, ...membersArr];

    allMembers.forEach((uid) => {
      io.to(`user_${uid}`).emit("group-added", {
        groupId,
        groupKey: returnedKey,
        groupName,
        groupImage,
      });
    });

    res.status(201).json({
      groupId,
      groupKey: returnedKey,
      groupName,
      groupImage,
    });
  } catch (err) {
    console.error("❌ Create group error:", err);
    res.status(500).json({ message: "Group creation failed" });
  }
};

export const getUserGroups = async (req, res) => {
  const userId = req.userId;

  try {
    const [resultSets] = await db.query("CALL sp_get_user_groups(?)", [userId]);

    res.json(resultSets[0]);
  } catch (err) {
    console.error("❌ Fetch groups error:", err);
    res.status(500).json({ message: "Failed to load groups" });
  }
};

export const addGroupMembers = async (req, res) => {
  const adderId = req.userId;
  const { groupId } = req.params;
  const { members } = req.body;

  if (!adderId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (!groupId || !Array.isArray(members) || members.length === 0) {
    return res.status(400).json({ message: "Invalid payload" });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // 1️⃣ Check if adder is admin
    const [adminRows] = await conn.query(
      `
      SELECT 1
      FROM group_members
      WHERE group_id = ?
        AND userId = ?
        AND role = 'admin'
      `,
      [groupId, adderId],
    );

    if (adminRows.length === 0) {
      await conn.rollback();
      return res.status(403).json({ message: "Only admins can add members" });
    }

    // 2️⃣ Insert members
    for (const memberId of members) {
      if (memberId === adderId) continue;

      await conn.query(
        `
        INSERT IGNORE INTO group_members
        (group_id, userId, role, added_by)
        VALUES (?, ?, 'member', ?)
        `,
        [groupId, memberId, adderId],
      );
    }

    await conn.commit();

    // 3️⃣ Return updated count
    const [countRows] = await conn.query(
      `
      SELECT COUNT(*) AS totalMembers
      FROM group_members
      WHERE group_id = ?
      `,
      [groupId],
    );

    res.json({
      message: "Members added successfully",
      totalMembers: countRows[0].totalMembers,
    });
  } catch (err) {
    await conn.rollback();
    console.error("❌ Add group members error:", err);
    res.status(500).json({ message: "Failed to add members" });
  } finally {
    conn.release();
  }
};
export const getGroupMessages = async (req, res) => {
  const viewerId = req.userId;
  const { groupId } = req.params;

  if (!viewerId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const [memberRows] = await db.query(
      `
     
      SELECT 1
      FROM group_members
      WHERE group_id = ? AND userId = ?
      `,
      [groupId, viewerId],
    );

    if (memberRows.length === 0) {
      return res
        .status(403)
        .json({ message: "You are not a member of this group" });
    }
    const [rows] = await db.query(
      `
      SELECT
  gm.message_id,
  gm.group_id,
  gm.sender_id,
  gm.message,
  gm.file_path,          
  gm.message_type,
  gm.created_at,
  gm.no_forward,
  COALESCE(uc.contact_name, 'Unknown') AS sender_name,
  u.mobile_no

FROM group_messages gm
JOIN users u ON u.userId = gm.sender_id
LEFT JOIN user_contacts uc
  ON uc.contact_userId = gm.sender_id
 AND uc.userId = ?
WHERE gm.group_id = ?
ORDER BY gm.created_at ASC
      `,
      [viewerId, groupId],
    );

    res.json(rows);
  } catch (err) {
    console.error("❌ Fetch group messages error:", err);
    res.status(500).json({ message: "Failed to load messages" });
  }
};
export const getGroupMembers = async (req, res) => {
  const { groupId } = req.params;
  const userId = req.userId;

  const conn = await db.getConnection();
  try {
    // Check membership
    const [memberCheck] = await conn.query(
      `SELECT 1 FROM group_members WHERE group_id = ? AND userId = ?`,
      [groupId, userId],
    );

    if (memberCheck.length === 0) {
      return res.status(403).json({ message: "Not a group member" });
    }

    const [members] = await conn.query(
      `
      SELECT 
        gm.userId,
        gm.role,
        u.name,
        u.profile_pic
      FROM group_members gm
      JOIN users u ON u.userId = gm.userId
      WHERE gm.group_id = ?
      `,
      [groupId],
    );

    res.json(members);
  } catch (err) {
    console.error("getGroupMembers error:", err);
    res.status(500).json({ message: "Failed to fetch group members" });
  } finally {
    conn.release();
  }
};
export const markGroupRead = async (req, res) => {
  const userId = req.userId;
  const { groupId } = req.params;

  await db.query(
    `
    INSERT INTO group_reads (group_id, user_id, last_read_at)
    VALUES (?, ?, NOW())
    ON DUPLICATE KEY UPDATE last_read_at = NOW()
    `,
    [groupId, userId],
  );

  res.json({ success: true });
};
