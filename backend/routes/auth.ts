// ------------------------------------------------------------
// backend/routes/auth.ts
// Contains the two API routes:
//   POST /api/signup  -> create a new user
//   POST /api/login   -> check email + password
//   PATCH /api/account -> verify password and update the current user's profile
//   DELETE /api/account -> verify password and delete the current user
// ------------------------------------------------------------

import { Router, type Request, type Response } from "express";
import User from "../models/User";
import type {
  ApiResponse,
  DeleteAccountBody,
  LoginBody,
  SignupBody,
  UpdateProfileBody,
} from "../shared/types";
import { signToken } from "../services/token";
import { sendError } from "../shared/errors";

const router = Router();

// Request<{}, ApiResponse, SignupBody> means:
//   {}          -> no URL params
//   ApiResponse -> the type of data we send back
//   SignupBody  -> the type of data in req.body
// Now TypeScript knows req.body.name exists, and checks what we send in res.json()

// ===================== SIGNUP =====================
router.post(
  "/signup",
  async (req: Request<{}, ApiResponse, Partial<SignupBody>>, res: Response<ApiResponse>) => {
    try {
      // Partial<> = fields might be missing, because the browser could send anything
      const body = req.body ?? {};
      const { name, email, dept, password } = body;

      // 1. Check that all fields are filled
      if (!name || !email || !dept || !password) {
        sendError(res, 400, "VALIDATION_ERROR", "Please fill in all fields.");
        return;
      }
      
      if (typeof password !== "string" || password.length < 6) {
        sendError(res, 400, "VALIDATION_ERROR", "Password must be at least 6 characters.");
        return;
      }
      if ([name, email, dept].some((value) => typeof value !== "string" || !value.trim()) ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        sendError(res, 400, "VALIDATION_ERROR", "Please provide a valid name, email, and department.");
        return;
      }

      if (body.role !== undefined && body.role !== "student" && body.role !== "reviewer") {
        sendError(res, 400, "VALIDATION_ERROR", "Role must be student or reviewer.");
        return;
      }
      if (body.role === "reviewer") {
        sendError(res, 403, "FORBIDDEN", "Reviewer accounts must be provisioned by an administrator.");
        return;
      }

      // 2. Check if the email is already registered
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        sendError(res, 409, "CONFLICT", "This email is already registered. Please login.");
        return;
      }

      // 3. Hash (scramble) the password before saving it
      //    Bun.password is built into Bun - it uses the strong "argon2" algorithm
      const hashedPassword = await Bun.password.hash(password);

      // 4. Save the new user in MongoDB
      // Public signup cannot grant reviewer privileges; reviewers are provisioned by an administrator.
      const user = await User.create({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        dept: dept.trim(),
        password: hashedPassword,
        role: "student",
      });

      // 5. Send a success reply (never send the password back!)
      res.status(201).json({
        message: "Signup successful! You can now login.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept, role: "student" },
      });
      
    } catch (err) {
      console.error("Signup error:", err);
      sendError(res, 500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
    }
  }
);

// ===================== LOGIN =====================
router.post(
  "/login",
  async (req: Request<{}, ApiResponse, Partial<LoginBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body ?? {};

      // 1. Check that both fields are filled
      if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
        sendError(res, 400, "VALIDATION_ERROR", "Please enter email and password.");
        return;
      }

      // 2. Find the user by email
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        sendError(res, 401, "UNAUTHORIZED", "Invalid email or password.");
        return;
      }

      // 3. Compare the typed password with the saved hash
      const isMatch = await Bun.password.verify(password, user.password);
      if (!isMatch) {
        sendError(res, 401, "UNAUTHORIZED", "Invalid email or password.");
        return;
      }

      // 4. Success!
      const token = signToken(user._id.toString(), user.role ?? "student");
      res.json({
        message: `Welcome back, ${user.name}!`,
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept, role: user.role },
        ...(token ? { token } : {}),
      });
      
    } catch (err) {
      console.error("Login error:", err);
      sendError(res, 500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
    }
  }
);

// ===================== UPDATE PROFILE =====================
router.patch(
  "/account",
  async (req: Request<{}, ApiResponse, Partial<UpdateProfileBody>>, res: Response<ApiResponse>) => {
    try {
      const { currentEmail, name, email, dept, currentPassword, newPassword, confirmPassword } = req.body ?? {};

      if (
        typeof currentEmail !== "string" || !currentEmail.trim() ||
        typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !email.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof dept !== "string" || !dept.trim() ||
        typeof currentPassword !== "string" || !currentPassword
      ) {
        sendError(res, 400, "VALIDATION_ERROR", "Please fill in all fields.");
        return;
      }

      const user = await User.findOne({ email: currentEmail.toLowerCase().trim() });
      if (!user || !(await Bun.password.verify(currentPassword, user.password))) {
        sendError(res, 401, "UNAUTHORIZED", "Invalid email or password.");
        return;
      }

      const wantsPasswordChange =
        (typeof newPassword === "string" && newPassword.length > 0) ||
        (typeof confirmPassword === "string" && confirmPassword.length > 0);

      if (wantsPasswordChange) {
        if (
          typeof newPassword !== "string" ||
          typeof confirmPassword !== "string"
        ) {
          sendError(res, 400, "VALIDATION_ERROR", "Please enter and confirm your new password.");
          return;
        }
        if (newPassword.length < 6) {
          sendError(res, 400, "VALIDATION_ERROR", "New password must be at least 6 characters.");
          return;
        }
        if (newPassword !== confirmPassword) {
          sendError(res, 400, "VALIDATION_ERROR", "New passwords do not match.");
          return;
        }
      }

      const normalizedEmail = email.toLowerCase().trim();
      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (existingUser) {
        sendError(res, 409, "CONFLICT", "This email is already registered.");
        return;
      }

      user.name = name.trim();
      user.email = normalizedEmail;
      user.dept = dept.trim().toUpperCase();
      if (wantsPasswordChange) {
        user.password = await Bun.password.hash(newPassword as string);
      }
      await user.save();

      res.json({
        message: "Profile updated successfully.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept, role: user.role },
      });
    } catch (err) {
      console.error("Profile update error:", err);
      sendError(res, 500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
    }
  }
);

// ===================== DELETE ACCOUNT =====================
router.delete(
  "/account",
  async (req: Request<{}, ApiResponse, Partial<DeleteAccountBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body ?? {};

      if (typeof email !== "string" || !email || typeof password !== "string" || !password) {
        sendError(res, 400, "VALIDATION_ERROR", "Please enter your email and password to delete your account.");
        return;
      }

      const normalizedEmail = email.toLowerCase();
      const user = await User.findOne({ email: normalizedEmail });
      if (!user || !(await Bun.password.verify(password, user.password))) {
        sendError(res, 401, "UNAUTHORIZED", "Invalid email or password.");
        return;
      }

      await User.deleteOne({ _id: user._id });
      res.json({ message: "Your account has been permanently deleted." });
    } catch (err) {
      console.error("Account deletion error:", err);
      sendError(res, 500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
    }
  }
);

export default router;
