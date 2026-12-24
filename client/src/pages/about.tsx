import { SitePage, PageHead, CloseCta, SIGN_UP } from "@/components/site";
import { Link } from "wouter";
import { QrCode, Globe, Zap, ChefHat, Target, Eye, Shield, TrendingUp, Users } from "lucide-react";

const SOLUTION = [
  { icon: QrCode, title: "QR-powered menus", desc: "One scan opens your full digital menu. No app downloads, no waiting, no complexity." },
  { icon: Globe, title: "Accessible to all", desc: "Built to be affordable for businesses of all sizes, especially those priced out of digital tools.", c: "y" },
  { icon: Zap, title: "Instant and simple", desc: "Set up in minutes, not days. The app is easy to use, so no tech skills are needed.", c: "r" },
  { icon: ChefHat, title: "Real-time orders", desc: "Orders flow straight to your dashboard with live notifications and table tracking." },
];

const VALUES = [
  { icon: Shield, title: "Simplicity", desc: "Every feature is designed to be easy. No manuals needed, no steep learning curve." },
  { icon: TrendingUp, title: "Affordability", desc: "Good tools don't have to come with big prices. We keep costs fair and transparent.", c: "y" },
  { icon: Users, title: "Reliability", desc: "Your restaurant runs every day, and so does our platform. Uptime and consistency come first.", c: "r" },
];

export default function AboutPage() {
  return (
    <SitePage>
      <PageHead
        eyebrow="Our story"
        title="Modernising dining,"
        em="one menu at a time."
        lead="Make a Brand is a simple, affordable app for cafes and restaurants: QR menus, table ordering, quick bills and live order management in one place."
      >
        <Link href={SIGN_UP} className="btn p">
          Start free
        </Link>
        <Link href="/contact" className="btn o">
          Talk to us
        </Link>
      </PageHead>

      <section className="band notop">
        <div className="wrap">
          <div className="panelx">
            <p className="eyb">The challenge</p>
            <h2>Busy hours shouldn't mean worse service.</h2>
            <p>
              Paper menus and waiter-only ordering often lead to delays, mix-ups and an uneven experience for guests. Restaurants,
              especially at peak hours, struggle to keep service quality up. Not for lack of effort, but because of{" "}
              <b>operational limits</b>.
            </p>
          </div>
        </div>
      </section>

      <section className="band white">
        <div className="wrap">
          <div className="sec-h">
            <p className="eyb">Our solution</p>
            <h2>
              How Make a Brand <em className="s">solves this.</em>
            </h2>
            <p className="lead">
              Guests browse the menu, place orders and get updates straight from their phone, which cuts waiting time and keeps your
              team focused on the food.
            </p>
          </div>
          <div className="cards four">
            {SOLUTION.map(({ icon: Icon, title, desc, c }) => (
              <div className={`card${c ? " " + c : ""}`} key={title}>
                <span className="ico">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="panelx lt">
            <p className="eyb">What sets us apart</p>
            <h2>Simple and affordable, on purpose.</h2>
            <p>
              Many tools on the market are expensive and complicated. Make a Brand is built around <b>simplicity and affordability</b>.
              Every cafe and restaurant, whatever its size, deserves modern tools that give guests what they expect today:{" "}
              <b>fast, smooth and easy</b>.
            </p>
          </div>

          <div className="cards two">
            <div className="card">
              <span className="ico">
                <Target />
              </span>
              <h3>Our mission</h3>
              <p>
                To modernise cafes and restaurants with the fast, smooth experience today's guests expect. Technology should make running
                a business easier, not harder.
              </p>
            </div>
            <div className="card y">
              <span className="ico">
                <Eye />
              </span>
              <h3>Our vision</h3>
              <p>
                To grow into a complete management platform for hotels, cafes and restaurants, bringing every essential job together in
                one place.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="band white">
        <div className="wrap">
          <div className="sec-h">
            <p className="eyb">Our values</p>
            <h2>
              What drives us <em className="s">every day.</em>
            </h2>
          </div>
          <div className="cards">
            {VALUES.map(({ icon: Icon, title, desc, c }) => (
              <div className={`card${c ? " " + c : ""}`} key={title}>
                <span className="ico">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div style={{ paddingTop: "clamp(72px, 10vw, 128px)" }}>
        <CloseCta
          title="Great businesses deserve"
          em="great tools."
          lead="Make a Brand exists so that good cafes and restaurants are never held back by outdated systems."
        />
      </div>
    </SitePage>
  );
}
