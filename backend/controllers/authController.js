import bcrypt from "bcryptjs";
import UserModel from "../models/UserModel.js";
import {
  clearAuthCookie,
  generateRandomToken,
  getCookieOptions,
  hashToken,
  PENDING_GOOGLE_COOKIE,
  REAUTH_COOKIE_NAME,
  serializeSafeUser,
  setAuthCookie,
  signEphemeralToken,
  validatePasswordStrength,
  verifyToken,
} from "../utils/authTokens.js";
import { extractRequestToken } from "../middleware/auth.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "../utils/mailer.js";

const BCRYPT_ROUNDS = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getClientUrl = () =>
  (process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

const isProd = () => process.env.NODE_ENV === "production";

const clearTempCookie = (res, name) => {
  const prod = isProd();
  res.clearCookie(name, {
    httpOnly: true,
    secure: prod,
    sameSite: prod ? "none" : "lax",
    path: "/",
  });
};

/* ================= USER SIGNUP ================= */
export const signup = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, acceptTerms } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, and confirm password are required.",
      });
    }

    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 100 characters.",
      });
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (!acceptTerms) {
      return res.status(400).json({
        success: false,
        message: "You must accept the Terms and Conditions to create an account.",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError,
      });
    }

    const existingUser = await UserModel.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const rawVerifyToken = generateRandomToken();

    // Always force role = "USER" regardless of any client payload
    const user = await UserModel.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role: "USER",
      authProviders: ["email"],
      isVerified: false,
      isActive: true,
      termsAccepted: true,
      termsAcceptedAt: new Date(),
      lastLogin: new Date(),
      emailVerificationTokenHash: hashToken(rawVerifyToken),
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const verifyUrl = `${getClientUrl()}/verify-email?token=${rawVerifyToken}`;
    sendVerificationEmail({
      to: user.email,
      name: user.name,
      verifyUrl,
    }).catch((err) => console.error("Verification email error:", err.message));

    if (!isProd()) {
      console.info(`[Dev Verify URL for ${user.email}]: ${verifyUrl}`);
    }

    setAuthCookie(res, user, false);

    return res.status(201).json({
      success: true,
      message: "Account created successfully. Please check your email to verify your address.",
      user: serializeSafeUser({ ...user.toObject(), _passwordSet: true }),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }
    console.error("Signup Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create account. Please try again later.",
    });
  }
};

/* ================= USER LOGIN ================= */
export const login = async (req, res) => {
  try {
    const { email, password, rememberMe = false } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email: cleanEmail }).select(
      "+passwordHash +googleId"
    );

    // Reject unknown users and do not allow ADMIN login through public user portal
    if (!user || user.role !== "USER") {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Please contact support.",
      });
    }

    if (!user.passwordHash) {
      return res.status(400).json({
        success: false,
        message: "This account uses Google Sign-In. Please continue with Google.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    user.lastLogin = new Date();
    await user.save();

    setAuthCookie(res, user, Boolean(rememberMe));

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      user: serializeSafeUser(user),
    });
  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

/* ================= ADMIN LOGIN ================= */
export const adminLogin = async (req, res) => {
  try {
    const { email, password, rememberMe = false } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Admin email and password are required.",
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const admin = await UserModel.findOne({ email: cleanEmail }).select(
      "+passwordHash +googleId"
    );

    if (!admin || admin.role !== "ADMIN") {
      return res.status(401).json({
        success: false,
        message: "Invalid administrator credentials.",
      });
    }

    if (!admin.isActive) {
      return res.status(403).json({
        success: false,
        message: "This administrator account is deactivated.",
      });
    }

    if (!admin.passwordHash) {
      return res.status(401).json({
        success: false,
        message: "Invalid administrator credentials.",
      });
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid administrator credentials.",
      });
    }

    admin.lastLogin = new Date();
    await admin.save();

    setAuthCookie(res, admin, Boolean(rememberMe));

    return res.status(200).json({
      success: true,
      message: "Administrator login successful.",
      user: serializeSafeUser(admin),
    });
  } catch (error) {
    console.error("Admin Login Error:", error);
    return res.status(500).json({
      success: false,
      message: "Authentication failed. Please try again.",
    });
  }
};

/* ================= GOOGLE OAUTH CALLBACK ================= */
export const googleCallback = async (req, res) => {
  const clientUrl = getClientUrl();
  try {
    if (!req.user?.googleId || !req.user?.email) {
      return res.redirect(`${clientUrl}/login?error=google_auth_failed`);
    }

    const { googleId, email, displayName, emailVerified, photo } = req.user;
    let stateData = { action: "login" };

    if (req.query.state) {
      try {
        stateData = verifyToken(String(req.query.state));
      } catch {
        return res.redirect(`${clientUrl}/login?error=invalid_oauth_state`);
      }
    }

    // 1. Re-authentication for Google-only account deletion
    if (stateData.action === "reauth" && stateData.userId) {
      const user = await UserModel.findById(stateData.userId).select("+googleId");
      if (!user || !user.isActive || user.googleId !== googleId) {
        return res.redirect(`${clientUrl}/account/settings?error=reauth_failed`);
      }
      const reauthToken = signEphemeralToken(
        { reauthFor: user._id.toString(), purpose: "delete_account" },
        "5m"
      );
      res.cookie(
        REAUTH_COOKIE_NAME,
        reauthToken,
        getCookieOptions({ maxAgeMs: 5 * 60 * 1000 })
      );
      return res.redirect(`${clientUrl}/account/settings?reauth=verified`);
    }

    // 2. Authenticated user linking Google from Account Settings
    if (stateData.action === "link" && stateData.userId) {
      const user = await UserModel.findById(stateData.userId).select(
        "+passwordHash +googleId"
      );
      if (!user || !user.isActive) {
        return res.redirect(`${clientUrl}/login?error=auth_required`);
      }
      if (user.role === "ADMIN") {
        return res.redirect(`${clientUrl}/admin/dashboard?error=admin_google_disabled`);
      }

      const conflict = await UserModel.findOne({
        googleId,
        _id: { $ne: user._id },
      });
      if (conflict) {
        return res.redirect(`${clientUrl}/account/settings?error=google_already_in_use`);
      }

      user.googleId = googleId;
      if (!user.authProviders.includes("google")) {
        user.authProviders.push("google");
      }
      if (!user.avatar && photo) {
        user.avatar = photo;
      }
      if (emailVerified && user.email === email) {
        user.isVerified = true;
      }
      await user.save();
      return res.redirect(`${clientUrl}/account/settings?google=linked`);
    }

    // 3. Public login / signup with Google
    let user = await UserModel.findOne({ googleId }).select("+passwordHash +googleId");

    if (user) {
      if (user.role === "ADMIN") {
        return res.redirect(`${clientUrl}/login?error=admin_must_use_admin_portal`);
      }
      if (!user.isActive) {
        return res.redirect(`${clientUrl}/login?error=account_disabled`);
      }
      user.lastLogin = new Date();
      if (!user.avatar && photo) user.avatar = photo;
      await user.save();

      setAuthCookie(res, user, true);
      return res.redirect(`${clientUrl}/dashboard`);
    }

    // Check if an account with the same email already exists without Google linked
    const existingByEmail = await UserModel.findOne({ email }).select(
      "+passwordHash +googleId"
    );

    if (existingByEmail) {
      if (existingByEmail.role === "ADMIN") {
        return res.redirect(`${clientUrl}/login?error=admin_must_use_admin_portal`);
      }
      if (!existingByEmail.isActive) {
        return res.redirect(`${clientUrl}/login?error=account_disabled`);
      }

      // Require password verification before linking Google to existing email account
      const pendingToken = signEphemeralToken(
        {
          googleId,
          email,
          displayName,
          photo,
          targetUserId: existingByEmail._id.toString(),
        },
        "10m"
      );

      res.cookie(
        PENDING_GOOGLE_COOKIE,
        pendingToken,
        getCookieOptions({ maxAgeMs: 10 * 60 * 1000 })
      );

      return res.redirect(`${clientUrl}/login?google_link_required=1`);
    }

    // New user registration via Google (always USER role)
    user = await UserModel.create({
      name: displayName,
      email,
      passwordHash: null,
      role: "USER",
      authProviders: ["google"],
      googleId,
      avatar: photo || "",
      isVerified: Boolean(emailVerified),
      isActive: true,
      termsAccepted: true,
      termsAcceptedAt: new Date(),
      lastLogin: new Date(),
    });

    setAuthCookie(res, user, true);
    return res.redirect(`${clientUrl}/dashboard`);
  } catch (error) {
    console.error("Google Callback Error:", error);
    return res.redirect(`${clientUrl}/login?error=google_auth_failed`);
  }
};

/* ================= CONFIRM LINK GOOGLE TO EXISTING EMAIL ACCOUNT ================= */
export const confirmGoogleLink = async (req, res) => {
  try {
    const pendingToken = req.cookies?.[PENDING_GOOGLE_COOKIE];
    const { password, rememberMe = true } = req.body;

    if (!pendingToken) {
      return res.status(400).json({
        success: false,
        message: "Google link session expired. Please try signing in with Google again.",
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: "Please enter your current account password to verify ownership.",
      });
    }

    let pending;
    try {
      pending = verifyToken(pendingToken);
    } catch {
      clearTempCookie(res, PENDING_GOOGLE_COOKIE);
      return res.status(400).json({
        success: false,
        message: "Google link request expired. Please try again.",
      });
    }

    const user = await UserModel.findById(pending.targetUserId).select(
      "+passwordHash +googleId"
    );

    if (!user || user.role !== "USER") {
      clearTempCookie(res, PENDING_GOOGLE_COOKIE);
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    if (!user.isActive) {
      clearTempCookie(res, PENDING_GOOGLE_COOKIE);
      return res.status(403).json({
        success: false,
        message: "Your account is deactivated.",
      });
    }

    if (!user.passwordHash) {
      clearTempCookie(res, PENDING_GOOGLE_COOKIE);
      return res.status(400).json({
        success: false,
        message: "Unable to verify password for this account.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password. Unable to link Google account.",
      });
    }

    const conflict = await UserModel.findOne({
      googleId: pending.googleId,
      _id: { $ne: user._id },
    });
    if (conflict) {
      clearTempCookie(res, PENDING_GOOGLE_COOKIE);
      return res.status(409).json({
        success: false,
        message: "This Google account is already linked to another ScrollFuel account.",
      });
    }

    user.googleId = pending.googleId;
    if (!user.authProviders.includes("google")) {
      user.authProviders.push("google");
    }
    if (!user.avatar && pending.photo) {
      user.avatar = pending.photo;
    }
    user.isVerified = true;
    user.lastLogin = new Date();
    await user.save();

    clearTempCookie(res, PENDING_GOOGLE_COOKIE);
    setAuthCookie(res, user, Boolean(rememberMe));

    return res.status(200).json({
      success: true,
      message: "Google account verified and linked successfully.",
      user: serializeSafeUser(user),
    });
  } catch (error) {
    console.error("Confirm Google Link Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to link Google account.",
    });
  }
};

/* ================= DISCONNECT GOOGLE ACCOUNT ================= */
export const disconnectGoogle = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id).select("+passwordHash +googleId");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    const hasGoogle = user.authProviders.includes("google") || Boolean(user.googleId);
    if (!hasGoogle) {
      return res.status(400).json({
        success: false,
        message: "Google authentication is not connected to this account.",
      });
    }

    // Prevent lockout: require password before disconnecting Google
    if (!user.passwordHash) {
      return res.status(400).json({
        success: false,
        code: "PASSWORD_REQUIRED",
        message:
          "Please set an account password before disconnecting Google so you do not lose access to your account.",
      });
    }

    const nextProviders = user.authProviders.filter((p) => p !== "google");
    if (!nextProviders.includes("email")) {
      nextProviders.push("email");
    }

    const updatedUser = await UserModel.findByIdAndUpdate(
      user._id,
      {
        $unset: { googleId: 1 },
        $set: { authProviders: nextProviders },
      },
      { new: true }
    ).select("+passwordHash");

    return res.status(200).json({
      success: true,
      message: "Google login disconnected. You can continue signing in with email and password.",
      user: serializeSafeUser(updatedUser),
    });
  } catch (error) {
    console.error("Disconnect Google Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to disconnect Google account.",
    });
  }
};

/* ================= LOGOUT ================= */
export const logout = async (req, res) => {
  try {
    const token = extractRequestToken(req);
    if (token) {
      try {
        const decoded = verifyToken(token);
        if (decoded?.sub) {
          await UserModel.findByIdAndUpdate(decoded.sub, {
            $inc: { tokenVersion: 1 },
          });
        }
      } catch {
        // Ignore expired/invalid token during logout
      }
    }

    clearAuthCookie(res);
    clearTempCookie(res, PENDING_GOOGLE_COOKIE);
    clearTempCookie(res, REAUTH_COOKIE_NAME);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    clearAuthCookie(res);
    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  }
};

/* ================= GET CURRENT USER ================= */
export const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

/* ================= UPDATE PROFILE ================= */
export const updateProfile = async (req, res) => {
  try {
    const { name, phone, company, bio } = req.body;

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must be at least 2 characters long.",
      });
    }

    const cleanName = String(name).trim().slice(0, 100);
    const cleanPhone = phone !== undefined ? String(phone).trim().slice(0, 30) : undefined;
    const cleanCompany = company !== undefined ? String(company).trim().slice(0, 120) : undefined;
    const cleanBio = bio !== undefined ? String(bio).trim().slice(0, 500) : undefined;

    const updates = { name: cleanName };
    if (cleanPhone !== undefined) updates.phone = cleanPhone;
    if (cleanCompany !== undefined) updates.company = cleanCompany;
    if (cleanBio !== undefined) updates.bio = cleanBio;

    const updatedUser = await UserModel.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("+passwordHash +googleId");

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: serializeSafeUser(updatedUser),
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update profile.",
    });
  }
};

/* ================= CHANGE OR SET PASSWORD ================= */
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!newPassword || !confirmNewPassword) {
      return res.status(400).json({
        success: false,
        message: "New password and confirmation are required.",
      });
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match.",
      });
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError,
      });
    }

    const user = await UserModel.findById(req.user.id).select("+passwordHash +googleId");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    if (user.passwordHash) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Current password is required.",
        });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Current password is incorrect.",
        });
      }
      const sameAsOld = await bcrypt.compare(newPassword, user.passwordHash);
      if (sameAsOld) {
        return res.status(400).json({
          success: false,
          message: "New password must be different from your current password.",
        });
      }
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    if (!user.authProviders.includes("email")) {
      user.authProviders.push("email");
    }
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    // Refresh current session cookie with new tokenVersion while revoking old sessions
    setAuthCookie(res, user, false);

    return res.status(200).json({
      success: true,
      message: "Password updated successfully.",
      user: serializeSafeUser(user),
    });
  } catch (error) {
    console.error("Change Password Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update password.",
    });
  }
};

/* ================= FORGOT PASSWORD ================= */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const genericMessage =
      "If an account exists with that email, a password reset link has been sent.";

    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email: cleanEmail });

    // Never reveal account existence or allow resetting ADMIN accounts via public forgot-password
    if (!user || !user.isActive || user.role !== "USER") {
      return res.status(200).json({
        success: true,
        message: genericMessage,
      });
    }

    const rawToken = generateRandomToken();
    user.resetPasswordTokenHash = hashToken(rawToken);
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const resetUrl = `${getClientUrl()}/reset-password?token=${rawToken}`;
    sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    }).catch((err) => console.error("Reset email error:", err.message));

    if (!isProd()) {
      console.info(`[Dev Reset URL for ${user.email}]: ${resetUrl}`);
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to process password reset request.",
    });
  }
};

/* ================= RESET PASSWORD ================= */
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;

    if (!token || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Reset token, new password, and confirmation are required.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError,
      });
    }

    const user = await UserModel.findOne({
      resetPasswordTokenHash: hashToken(token),
      resetPasswordExpires: { $gt: new Date() },
      role: "USER",
    }).select("+resetPasswordTokenHash +resetPasswordExpires");

    if (!user || !user.isActive) {
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or has expired.",
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    if (!user.authProviders.includes("email")) {
      user.authProviders.push("email");
    }
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Your password has been reset. You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reset password.",
    });
  }
};

/* ================= VERIFY EMAIL ================= */
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Verification token is required.",
      });
    }

    const user = await UserModel.findOne({
      emailVerificationTokenHash: hashToken(token),
      emailVerificationExpires: { $gt: new Date() },
    }).select("+emailVerificationTokenHash +emailVerificationExpires");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Verification link is invalid or has expired.",
      });
    }

    user.isVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email verified successfully.",
    });
  } catch (error) {
    console.error("Verify Email Error:", error);
    return res.status(500).json({
      success: false,
      message: "Email verification failed.",
    });
  }
};

/* ================= RESEND VERIFICATION EMAIL ================= */
export const resendVerification = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "Account not found." });
    }
    if (user.isVerified) {
      return res.status(200).json({
        success: true,
        message: "Your email is already verified.",
      });
    }

    const rawVerifyToken = generateRandomToken();
    user.emailVerificationTokenHash = hashToken(rawVerifyToken);
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const verifyUrl = `${getClientUrl()}/verify-email?token=${rawVerifyToken}`;
    await sendVerificationEmail({
      to: user.email,
      name: user.name,
      verifyUrl,
    });

    if (!isProd()) {
      console.info(`[Dev Verify URL for ${user.email}]: ${verifyUrl}`);
    }

    return res.status(200).json({
      success: true,
      message: "Verification email sent. Please check your inbox.",
    });
  } catch (error) {
    console.error("Resend Verification Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send verification email.",
    });
  }
};

/* ================= DELETE OWN ACCOUNT ================= */
export const deleteAccount = async (req, res) => {
  try {
    if (req.user.role === "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Administrator accounts cannot be deleted via user self-service.",
      });
    }

    const { confirmText, currentPassword } = req.body || {};

    if (confirmText !== "DELETE") {
      return res.status(400).json({
        success: false,
        message: 'Please type "DELETE" to confirm permanent account deletion.',
      });
    }

    const user = await UserModel.findById(req.user.id).select("+passwordHash +googleId");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    // Reauthentication check: password if set, or recent Google reauth cookie for Google-only accounts
    if (user.passwordHash) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Please enter your password to confirm account deletion.",
        });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Incorrect password. Account deletion cancelled.",
        });
      }
    } else {
      const reauthCookie = req.cookies?.[REAUTH_COOKIE_NAME];
      let reauthValid = false;
      if (reauthCookie) {
        try {
          const decoded = verifyToken(reauthCookie);
          reauthValid =
            decoded?.reauthFor === user._id.toString() &&
            decoded?.purpose === "delete_account";
        } catch {
          reauthValid = false;
        }
      }
      if (!reauthValid) {
        return res.status(403).json({
          success: false,
          code: "REAUTH_REQUIRED",
          message: "Please re-authenticate with Google before deleting your account.",
        });
      }
    }

    await UserModel.findByIdAndDelete(user._id);

    clearAuthCookie(res);
    clearTempCookie(res, PENDING_GOOGLE_COOKIE);
    clearTempCookie(res, REAUTH_COOKIE_NAME);

    return res.status(200).json({
      success: true,
      message: "Your ScrollFuel account has been permanently deleted.",
    });
  } catch (error) {
    console.error("Delete Account Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete account.",
    });
  }
};
