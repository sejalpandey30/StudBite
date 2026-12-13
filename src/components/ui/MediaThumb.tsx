import Image from "next/image";
import { cn } from "@/lib/utils";

export function MediaThumb({
  src,
  alt,
  aspect = "aspect-[4/3]",
  className,
  priority = false,
}: {
  src: string;
  alt: string;
  aspect?: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-100",
        aspect,
        className
      )}
    >
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover transition duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
