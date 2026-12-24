import { Link } from "wouter";
import { SitePage, PageHead } from "@/components/site";

export default function NotFound() {
  return (
    <SitePage>
      <PageHead
        center
        eyebrow="404"
        title="This page"
        em="wandered off."
        lead="The page you're looking for doesn't exist or has moved. Let's get you back on track."
      >
        <Link href="/" className="btn p">
          Back to home
        </Link>
        <Link href="/pricing" className="btn o">
          See pricing
        </Link>
      </PageHead>
      <div style={{ height: "clamp(48px, 8vw, 96px)" }} />
    </SitePage>
  );
}
