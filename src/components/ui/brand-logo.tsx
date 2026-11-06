import Image from "next/image";

const dimensions = {
  logo: { width: 552, height: 128 },
  wordmark: { width: 400, height: 100 },
  icon: { width: 128, height: 128 },
} as const;

type BrandLogoProps = {
  variant?: keyof typeof dimensions;
  appearance?: "color" | "white";
  height?: number;
  className?: string;
  alt?: string;
};

export function BrandLogo({
  variant = "logo",
  appearance = "color",
  height = 40,
  className,
  alt = "ShareMe",
}: BrandLogoProps) {
  const size = dimensions[variant];
  const suffix = appearance === "white" ? "-white" : "";

  return (
    <Image
      src={`/brand/shareme-${variant}${suffix}.svg`}
      alt={alt}
      width={Math.round((height * size.width) / size.height)}
      height={height}
      className={className}
    />
  );
}
