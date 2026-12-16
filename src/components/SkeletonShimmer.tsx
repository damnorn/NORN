export function SkeletonShimmerBlock({ className = "h-24 w-full" }: { className?: string }) {
  return <div className={`skeleton-shimmer rounded-2xl ${className}`} />;
}
