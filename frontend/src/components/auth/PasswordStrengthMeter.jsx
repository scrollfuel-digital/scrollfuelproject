import React from "react";
import { Check, X } from "lucide-react";

// eslint-disable-next-line react-refresh/only-export-components
export function evaluatePassword(password = "") {
  const checks = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One lowercase letter", met: /[a-z]/.test(password) },
    { label: "One number", met: /[0-9]/.test(password) },
    { label: "One special character", met: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter((c) => c.met).length;
  const isStrong = score === checks.length;
  return { checks, score, isStrong };
}

export default function PasswordStrengthMeter({ password = "" }) {
  if (!password) return null;

  const { checks, score } = evaluatePassword(password);

  const label =
    score <= 2 ? "Weak" : score === 3 ? "Fair" : score === 4 ? "Good" : "Strong";
  const barColor =
    score <= 2
      ? "#ef4444"
      : score === 3
        ? "#ffc93b"
        : score === 4
          ? "#84cc16"
          : "#8bc53f";

  return (
    <div className="mt-2.5 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-500 dark:text-gray-400 font-medium">Password strength</span>
        <span className="font-bold" style={{ color: barColor }}>
          {label}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className="h-1.5 rounded-full transition-all duration-300"
            style={{
              backgroundColor: score >= step ? barColor : "#374151",
            }}
          />
        ))}
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
        {checks.map((c) => (
          <li
            key={c.label}
            className={`flex items-center gap-1.5 text-[11px] ${
              c.met
                ? "text-[#8bc53f] font-medium"
                : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {c.met ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
