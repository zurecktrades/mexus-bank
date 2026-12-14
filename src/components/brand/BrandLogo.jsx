import React from "react";
import { useThemeStore } from "../../store/useThemeStore";

export default function BrandLogo({
  className = "h-8 w-auto object-contain",
  alt = "Mexus Bank",
  showWordmark = false,
}) {
  const theme = useThemeStore((s) => s.theme);
  const logoSrc = theme === "dark" ? "/dg-logo.png" : "/dg-logo.png";

  return (
    <span className="inline-flex items-center gap-2 select-none">
      <img
        src={logoSrc}
        alt={alt}
        className={className}
        loading="eager"
      />
      {showWordmark && (
        <span className="font-bold text-lg tracking-tight text-mexus-navy dark:text-white">
          Mexus<span className="text-mexus-blue">Bank</span>
        </span>
      )}
    </span>
  );
}