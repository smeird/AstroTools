import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>Astrotools</span>
      <a href="/find#quantities">Quantity index</a>
      <Link href="/calculations" prefetch={false}>
        Calculation report
      </Link>
    </footer>
  );
}
