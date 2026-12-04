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
            const { name, email, dept, password } = req.body;

      // 1. Check that all fields are filled
            if (!name || !email || !dept || !password) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
      
      if (password.length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }

      // 2. Check if the email is already registered
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        res.status(400).json({ message: "This email is already registered. Please login." });
        return;
      }

      // 3. Hash (scramble) the password before saving it
      //    Bun.password is built into Bun - it uses the strong "argon2" algorithm
      const hashedPassword = await Bun.password.hash(password);

      // 4. Save the new user in MongoDB
            const user = await User.create({ name, email, dept, password: hashedPassword });

      // 5. Send a success reply (never send the password back!)
           res.status(201).json({
        message: "Signup successful! You can now login.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
      
    } catch (err) {
      console.error("Signup error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== LOGIN =====================
router.post(
  "/login",
  async (req: Request<{}, ApiResponse, Partial<LoginBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body;

      // 1. Check that both fields are filled
      if (!email || !password) {
        res.status(400).json({ message: "Please enter email and password." });
        return;
      }

      // 2. Find the user by email
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 3. Compare the typed password with the saved hash
      const isMatch = await Bun.password.verify(password, user.password);
      if (!isMatch) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 4. Success!
        res.json({
        message: `Welcome back, ${user.name}!`,
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
      
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== UPDATE PROFILE =====================
router.patch(
  "/account",
  async (req: Request<{}, ApiResponse, Partial<UpdateProfileBody>>, res: Response<ApiResponse>) => {
    try {
      const { currentEmail, name, email, dept, currentPassword, newPassword, confirmPassword } = req.body;

      if (
        typeof currentEmail !== "string" || !currentEmail.trim() ||
        typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !email.trim() ||
        typeof dept !== "string" || !dept.trim() ||
        typeof currentPassword !== "string" || !currentPassword
      ) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }

      const user = await User.findOne({ email: currentEmail.toLowerCase().trim() });
      if (!user || !(await Bun.password.verify(currentPassword, user.password))) {
        res.status(401).json({ message: "Invalid email or password." });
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
          res.status(400).json({ message: "Please enter and confirm your new password." });
          return;
        }
        if (newPassword.length < 6) {
          res.status(400).json({ message: "New password must be at least 6 characters." });
          return;
        }
        if (newPassword !== confirmPassword) {
          res.status(400).json({ message: "New passwords do not match." });
          return;
        }
      }

      const normalizedEmail = email.toLowerCase().trim();
      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (existingUser) {
        res.status(409).json({ message: "This email is already registered." });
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
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (err) {
      console.error("Profile update error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== DELETE ACCOUNT =====================
router.delete(
  "/account",
  async (req: Request<{}, ApiResponse, Partial<DeleteAccountBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body;

      if (typeof email !== "string" || !email || typeof password !== "string" || !password) {
        res.status(400).json({ message: "Please enter your email and password to delete your account." });
        return;
      }

      const normalizedEmail = email.toLowerCase();
      const user = await User.findOne({ email: normalizedEmail });
      if (!user || !(await Bun.password.verify(password, user.password))) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      await User.deleteOne({ _id: user._id });
      res.json({ message: "Your account has been permanently deleted." });
    } catch (err) {
      console.error("Account deletion error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

export default router;
