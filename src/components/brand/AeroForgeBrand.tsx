import React from "react";

export function AeroForgeLogo({
  className = "h-8 w-8",
  light = false,
}: {
  className?: string;
  light?: boolean;
}) {
  const strokeMain = light ? "#F8FAFC" : "#0F172A";
  const bodyFill = light ? "#1E293B" : "#FFFFFF";
  const armStroke = light ? "#94A3B8" : "#334155";

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M9.5 9.5L16.5 16.5M30.5 9.5L23.5 16.5M9.5 30.5L16.5 23.5M30.5 30.5L23.5 23.5"
        stroke={armStroke}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M16.5 13.5L20 10.5L23.5 13.5V26.5L20 29.5L16.5 26.5V13.5Z"
        fill={bodyFill}
        stroke={strokeMain}
        strokeWidth="1.8"
      />
      <circle
        cx="9"
        cy="9"
        r="5"
        stroke="#F59E0B"
        strokeWidth="1.75"
        strokeDasharray="6 3"
      />
      <circle
        cx="31"
        cy="9"
        r="5"
        stroke="#F59E0B"
        strokeWidth="1.75"
        strokeDasharray="6 3"
      />
      <circle
        cx="9"
        cy="31"
        r="5"
        stroke="#0284C7"
        strokeWidth="1.75"
        strokeDasharray="6 3"
      />
      <circle
        cx="31"
        cy="31"
        r="5"
        stroke="#0284C7"
        strokeWidth="1.75"
        strokeDasharray="6 3"
      />
      <circle cx="20" cy="19.5" r="2.2" fill="#F59E0B" />
    </svg>
  );
}

export function IconRotorBlade({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 9.8C12 6.5 14.5 3.5 16.5 4.2C18 4.7 15.2 9.2 13.8 10.6M13.9 13.1C16.8 14.8 18.2 18.4 16.6 19.6C15.3 20.6 12.8 16 12.3 14.1M10.1 13.1C7.2 14.8 5.8 18.4 7.4 19.6C8.7 20.6 11.2 16 11.7 14.1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconFlightCore({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="6"
        y="6"
        width="12"
        height="12"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect x="9.5" y="9.5" width="5" height="5" rx="0.8" fill="currentColor" />
      <path
        d="M9 3V6M15 3V6M9 18V21M15 18V21M3 9H6M3 15H6M18 9H21M18 15H21"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconAdvisorMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <polygon
        points="12,2.5 20.5,7.5 20.5,16.5 12,21.5 3.5,16.5 3.5,7.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 5.5V9M12 15V18.5M6.2 8.7L9.3 10.5M14.7 13.5L17.8 15.3M17.8 8.7L14.7 10.5M9.3 13.5L6.2 15.3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconAirframeSocket({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 5L10 10M19 5L14 10M5 19L10 14M19 19L14 14"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="5" cy="5" r="2" fill="currentColor" />
      <circle cx="19" cy="5" r="2" fill="currentColor" />
      <circle cx="5" cy="19" r="2" fill="currentColor" />
      <circle cx="19" cy="19" r="2" fill="currentColor" />
    </svg>
  );
}
