import crypto from "crypto";
import jwt from "jsonwebtoken";

export const AUTH_COOKIE_NAME = "sf_token";
export const PENDING_GOOGLE_COOKIE = "sf_pending_google";
export const REAUTH_COOKIE_NAME = "sf_reauth";

const isProd = () => process.env.NODE_ENV === "production";

export const getCookieOptions = ({ rememberMe = false, maxAgeMs } = {}) => {
  const prod = isProd();
  const base = {
    httpOnly: true,
    secure: prod,
    sameSite: prod ? "none" : "lax",
    path: "/",
  };
  if (typeof maxAgeMs === "number") {
    return { ...base, maxAge: maxAgeMs };
  }
  if (rememberMe) {
    return { ...base, maxAge: 30 * 24 * 60 * 60 * 1000 };
  }
  // Session cookie when rememberMe is false (or fallback 1 day if configured)
  return base;
};

export const signAuthToken = (user, rememberMe = false) => {
  const expiresIn = rememberMe
    ? process.env.JWT_REMEMBER_EXPIRES_IN || "30d"
    : process.env.JWT_EXPIRES_IN || "1d";

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tv: user.tokenVersion ?? 0,
    },
    process.env.JWT_SECRET,
    { expiresIn }
  );
};

export const setAuthCookie = (res, user, rememberMe = false) => {
  const token = signAuthToken(user, rememberMe);
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions({ rememberMe }));
  return token;
};

export const clearAuthCookie = (res) => {
  const prod = isProd();
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: prod,
    sameSite: prod ? "none" : "lax",
    path: "/",
  });
};

export const signEphemeralToken = (payload, expiresIn = "10m") =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });

export const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

export const generateRandomToken = () => crypto.randomBytes(32).toString("hex");

export const hashToken = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");

export const validatePasswordStrength = (password = "") => {
  if (typeof password !== "string") {
    return "Password must be a valid string.";
  }
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (password.length > 128) {
    return "Password cannot exceed 128 characters.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must include at least one special character.";
  }
  return null;
};

export const serializeSafeUser = (user) => {
  if (!user) return null;
  const providers = Array.isArray(user.authProviders) ? user.authProviders : [];
  const hasPassword = Boolean(user.passwordHash || user._passwordSet);
  const googleConnected = providers.includes("google") || Boolean(user.googleId);

  return {
    id: user._id?.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    authProviders: providers,
    googleConnected,
    passwordSet: hasPassword,
    avatar: user.avatar || "",
    phone: user.phone || "",
    company: user.company || "",
    bio: user.bio || "",
    isVerified: Boolean(user.isVerified),
    isActive: Boolean(user.isActive),
    lastLogin: user.lastLogin || null,
    createdAt: user.createdAt || null,
    updatedAt: user.updatedAt || null,
  };
};
