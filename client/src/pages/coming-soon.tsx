import { Link } from "wouter";
import { SitePage, PageHead } from "@/components/site";

export default function ComingSoonPage() {
  return (
    <SitePage>
      <PageHead
        center
        eyebrow="Coming soon"
        title="Something good is"
        em="on its way."
        lead="We're working on it. Stay tuned for updates, or start your free month in the meantime."
      >
        <Link href="/" className="btn p">
          Back to home
        </Link>
        <Link href="/contact" className="btn o">
          Talk to us
        </Link>
      </PageHead>
      <div style={{ height: "clamp(48px, 8vw, 96px)" }} />
    </SitePage>
  );
}
