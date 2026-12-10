import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import dotenv from "dotenv";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";
const BASE_URL =
  process.env.BASE_URL ||
  (isProduction ? "https://scrollfuelproject.onrender.com" : "http://localhost:8000");

const CALLBACK_URL =
  process.env.GOOGLE_CALLBACK_URL || `${BASE_URL}/api/auth/google/callback`;

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: CALLBACK_URL,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const emailObj = profile.emails?.[0];
          const googleProfile = {
            googleId: profile.id,
            displayName: profile.displayName || emailObj?.value?.split("@")[0] || "ScrollFuel User",
            email: emailObj?.value?.toLowerCase() || "",
            emailVerified: Boolean(emailObj?.verified ?? profile._json?.email_verified),
            photo: profile.photos?.[0]?.value || "",
          };
          return done(null, googleProfile);
        } catch (error) {
          return done(error, null);
        }
      }
    )
  );
} else {
  console.warn("[Passport] GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET missing. Google OAuth strategy not registered.");
}

export default passport;
