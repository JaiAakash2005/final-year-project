import express from "express";
import { userAuth } from "../controller/authController.js";
import {
  checkContact,
  addContact,
  inviteContact,
  updateProfile,
  uploadUserPhoto,
  resizeUserPhoto,
  getMyProfile,
} from "../controller/userController.js";
export const router = express.Router();

router.post(
  "/profile",
  userAuth,
  uploadUserPhoto,
  resizeUserPhoto,
  updateProfile,
);
router.get("/me", userAuth, getMyProfile);

router.post("/contacts/check", userAuth, checkContact);
router.post("/contacts/add", userAuth, addContact);
router.post("/contacts/invite", userAuth, inviteContact);
