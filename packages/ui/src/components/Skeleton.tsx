type SkeletonProps = {
  width?: string;
  height?: string;
  radius?: string;
};

export function Skeleton({ width = "100%", height = "16px", radius = "10px" }: SkeletonProps) {
  return <span className="vk-skeleton" style={{ width, height, borderRadius: radius }} aria-hidden="true" />;
}
