"use client";

export function CategorySkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-[#121214] border border-gray-800 rounded-2xl p-3 animate-pulse">
          <div className="h-3 bg-gray-800 rounded-full w-3/4 mb-2" />
          <div className="h-2.5 bg-gray-800/60 rounded-full w-1/2 mb-3" />
          <div className="h-5 bg-gray-800/40 rounded-full w-14" />
        </div>
      ))}
    </div>
  );
}

export function DishCardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-[#121214] border border-gray-800/90 rounded-3xl p-3.5 flex gap-3.5 items-center animate-pulse">
          {/* Image placeholder */}
          <div className="w-20 h-20 rounded-2xl bg-gray-800 shrink-0" />
          {/* Content placeholder */}
          <div className="flex-1 space-y-2">
            <div className="flex gap-1.5">
              <div className="h-4 bg-gray-800/60 rounded-full w-14" />
              <div className="h-4 bg-gray-800/40 rounded-full w-16" />
            </div>
            <div className="h-3.5 bg-gray-800 rounded-full w-3/4" />
            <div className="h-2.5 bg-gray-800/50 rounded-full w-full" />
            <div className="flex items-center justify-between mt-1">
              <div className="h-4 bg-gray-800 rounded-full w-16" />
              <div className="h-3 bg-gray-800/40 rounded-full w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DishDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      {/* Image */}
      <div className="w-full h-64 bg-gray-800 rounded-b-none" />
      {/* Title and price */}
      <div className="px-5 space-y-2">
        <div className="flex justify-between">
          <div className="h-6 bg-gray-800 rounded-full w-2/3" />
          <div className="h-6 bg-gray-800 rounded-full w-16" />
        </div>
        <div className="h-3 bg-gray-800/60 rounded-full w-full" />
        <div className="h-3 bg-gray-800/40 rounded-full w-4/5" />
      </div>
      {/* Spice & Portion */}
      <div className="px-5 grid grid-cols-2 gap-3">
        <div className="h-16 bg-gray-800/60 rounded-2xl" />
        <div className="h-16 bg-gray-800/60 rounded-2xl" />
      </div>
      {/* Ingredients */}
      <div className="px-5 space-y-2">
        <div className="h-3 bg-gray-800/50 rounded-full w-24" />
        <div className="flex gap-1.5 flex-wrap">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-7 bg-gray-800/40 rounded-xl w-16" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function WelcomeSkeleton() {
  return (
    <div className="bg-gradient-to-br from-gray-900 via-[#141414] to-black border border-gray-800 rounded-3xl p-5 animate-pulse space-y-3">
      <div className="h-4 bg-gray-800/60 rounded-full w-28" />
      <div className="h-6 bg-gray-800 rounded-full w-3/4" />
      <div className="h-3 bg-gray-800/40 rounded-full w-full" />
      <div className="h-14 bg-gray-800/30 rounded-2xl w-full" />
      <div className="grid grid-cols-3 gap-2">
        <div className="h-10 bg-gray-800/40 rounded-xl" />
        <div className="h-10 bg-gray-800/40 rounded-xl" />
        <div className="h-10 bg-gray-800/40 rounded-xl" />
      </div>
    </div>
  );
}
