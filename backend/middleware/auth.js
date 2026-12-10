import UserModel from "../models/UserModel.js";
import {
  AUTH_COOKIE_NAME,
  clearAuthCookie,
  serializeSafeUser,
  verifyToken,
} from "../utils/authTokens.js";

export const extractRequestToken = (req) => {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  const authHeader = req.header("Authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
};

export const requireAuth = async (req, res, next) => {
  try {
    const token = extractRequestToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      clearAuthCookie(res);
      const isExpired = err?.name === "TokenExpiredError";
      return res.status(401).json({
        success: false,
        message: isExpired
          ? "Session expired. Please log in again."
          : "Invalid authentication token.",
      });
    }

    if (!decoded?.sub) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    const user = await UserModel.findById(decoded.sub).select(
      "+passwordHash +googleId"
    );

    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: "Account not found. Please log in again.",
      });
    }

    if (!user.isActive) {
      clearAuthCookie(res);
      return res.status(403).json({
        success: false,
        message: "Your account is deactivated. Please contact support.",
      });
    }

    if ((user.tokenVersion ?? 0) !== (decoded.tv ?? 0)) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: "Session has been revoked. Please log in again.",
      });
    }

    if (decoded.role && decoded.role !== user.role) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: "Session privileges changed. Please log in again.",
      });
    }

    req.authUser = serializeSafeUser(user);
    req.userDoc = user;
    // Strip sensitive fields from req.user object for safety
    req.user = req.authUser;
    next();
  } catch (error) {
    console.error("Auth Middleware Error:", error);
    return res.status(500).json({
      success: false,
      message: "Authentication verification failed.",
    });
  }
};

export const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: you do not have permission to access this resource.",
    });
  }
  next();
};

export const requireAdmin = requireRole("ADMIN");
export const requireUser = requireRole("USER");

export default requireAuth;
