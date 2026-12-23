"use client";

interface DishMediaProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
}

export function isVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const lowercase = url.toLowerCase();
  return (
    lowercase.endsWith(".mp4") ||
    lowercase.endsWith(".mov") ||
    lowercase.endsWith(".webm") ||
    lowercase.endsWith(".m4v") ||
    lowercase.includes(".mp4?") ||
    lowercase.includes("/dishes/") && (lowercase.includes("mp4") || lowercase.includes("video"))
  );
}

export function DishMedia({ src, alt, className = "w-full h-full object-cover" }: DishMediaProps) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-amber-100 text-amber-800 font-black text-xs ${className}`}>
        🍽️
      </div>
    );
  }

  if (isVideoUrl(src)) {
    return (
      <video
        src={src}
        autoPlay
        loop
        muted
        playsInline
        className={`${className} bg-black`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={(e) => {
        // Fallback if image load fails
        (e.target as HTMLElement).style.display = "none";
      }}
    />
  );
}
