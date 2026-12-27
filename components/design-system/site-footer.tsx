import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>Astrotools</span>
      <Link href="/find#quantities" prefetch={false}>
        Quantity index
      </Link>
      <Link href="/calculations" prefetch={false}>
        Calculation report
      </Link>
    </footer>
  );
}
