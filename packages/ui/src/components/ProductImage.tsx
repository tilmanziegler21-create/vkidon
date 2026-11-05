type ProductImageProps = {
  src?: string | null;
  alt: string;
  emptyLabel: string;
};

export function ProductImage({ src, alt, emptyLabel }: ProductImageProps) {
  return (
    <div className="vk-image">
      {src ? (
        <img src={src} alt={alt} />
      ) : (
        <span className="vk-image-empty">{emptyLabel}</span>
      )}
    </div>
  );
}
