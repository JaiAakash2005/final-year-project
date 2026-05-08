import express from "express";
import {
  createGroup,
  getUserGroups,
  addGroupMembers,
  getGroupMessages,
  getGroupMembers,
  markGroupRead,
} from "../controller/groupController.js";
import { userAuth } from "../controller/authController.js";

const router = express.Router();
import multer from "multer";

const upload = multer({ storage: multer.memoryStorage() });

router.post(
  "/groups",
  userAuth, // sets req.userId
  upload.fields([{ name: "groupImage", maxCount: 1 }]),
  // parses FormData
  createGroup,
);

router.get("/groups", userAuth, getUserGroups);
router.post("/groups/:groupId/members", userAuth, addGroupMembers);
router.get("/groups/:groupId/members", userAuth, getGroupMembers);
router.get("/groups/:groupId/messages", userAuth, getGroupMessages);
// router.get("/:groupId/settings", userAuth, getGroupSettings);
// router.post("/:groupId/settings", userAuth, updateGroupSettings);
router.post("/groups/:groupId/read", userAuth, markGroupRead);

export default router;
