import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle } from "lucide-react";
import { apiFetch } from "../../utils/api";
import { useAuth } from "../../context/AuthContext";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState(token ? "verifying" : "error");
  const [message, setMessage] = useState(
    token ? "Verifying your email address..." : "Missing verification token."
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await apiFetch("/api/auth/verify-email", {
          method: "POST",
          body: JSON.stringify({ token }),
        });
        if (!cancelled) {
          setStatus("success");
          setMessage(data.message || "Email verified successfully!");
          refreshUser();
        }
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setMessage(err.message || "Verification link is invalid or expired.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, refreshUser]);

  return (
    <div className="min-h-screen pt-28 pb-16 px-4 bg-white dark:bg-black text-black dark:text-white flex items-center justify-center">
      <div className="w-full max-w-md bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-8 text-center shadow-2xl">
        {status === "verifying" && (
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-gray-300 border-t-[#8bc53f] rounded-full animate-spin" />
            <p className="text-sm font-medium">{message}</p>
          </div>
        )}
        {status === "success" && (
          <div className="space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#8bc53f]/15 text-[#8bc53f] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold">Email Verified</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">{message}</p>
            <Link
              to="/dashboard"
              className="inline-block px-6 py-2.5 rounded-xl bg-[#8bc53f] text-black font-bold text-sm hover:opacity-90 transition"
            >
              Go to User Panel
            </Link>
          </div>
        )}
        {status === "error" && (
          <div className="space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
              <XCircle className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold">Verification Failed</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">{message}</p>
            <Link
              to="/login"
              className="inline-block px-6 py-2.5 rounded-xl bg-[#8bc53f] text-black font-bold text-sm hover:opacity-90 transition"
            >
              Go to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
