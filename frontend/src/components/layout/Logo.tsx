import Image from "next/image";
import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" aria-label="ShopFlow home" className="block rounded-lg">
      {/* The link already has a label, so the image is decorative. */}
      <Image src="/logo.png" alt="" width={640} height={134} priority className="h-9 w-auto" />
    </Link>
  );
}
