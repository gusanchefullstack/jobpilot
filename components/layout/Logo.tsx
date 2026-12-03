import Image from "next/image";
import Link from "next/link";

import logo from "@/public/logo.png";

type Props = {
  preload?: boolean;
};

export function Logo({ preload = false }: Props) {
  return (
    <Link href="/" aria-label="JobPilot home" className="inline-flex shrink-0">
      <Image src={logo} alt="JobPilot" preload={preload} className="h-9 w-auto" />
    </Link>
  );
}
