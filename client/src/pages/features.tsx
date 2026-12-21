import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import {
  QrCode,
  Smartphone,
  ArrowRight,
  RefreshCw,
  Camera,
  Leaf,
  ToggleRight,
  FileSpreadsheet,
  Layers,
  Bell,
  Hash,
  MessageCircle,
  ReceiptIndianRupee,
  Printer,
  Palette,
  Image,
  Share2,
  BarChart3,
  Download,
} from "lucide-react";
import { Link } from "wouter";
import { useScrollTop } from "@/hooks/use-scroll-top";
import { Reveal, Section, SectionHeading, GrowthTag } from "@/components/marketing";

type Feature = {
  icon: typeof QrCode;
  title: string;
  desc: string;
  growth?: boolean;
};

const GROUPS: { eyebrow: string; title: string; sub: string; features: Feature[] }[] = [
  {
    eyebrow: "Your menu",
    title: "A menu that's always up to date.",
    sub: "Build it once from your phone. Change it whenever you like, without reprinting anything.",
    features: [
      {
        icon: RefreshCw,
        title: "Live updates",
        desc: "Change prices, add dishes or mark items sold out. Customers see the change straight away.",
      },
      {
        icon: ToggleRight,
        title: "Sold-out switch",
        desc: "Out of an ingredient? Switch the dish off with one tap and back on when you restock.",
      },
      {
        icon: Camera,
        title: "Food photos",
        desc: "Upload a photo for each dish. A built-in cropper keeps every picture the same shape.",
      },
      {
        icon: Leaf,
        title: "Veg and non-veg marks",
        desc: "Clear veg / non-veg indicators on every dish so customers can find what they eat.",
      },
      {
        icon: Layers,
        title: "Categories",
        desc: "Group dishes into categories like Starters, Mains and Drinks so customers find things quickly.",
      },
      {
        icon: FileSpreadsheet,
        title: "Import from Excel",
        desc: "Fill in our spreadsheet template and upload your whole menu in one go.",
      },
    ],
  },
  {
    eyebrow: "Ordering",
    title: "Orders from the table, straight to your screen.",
    sub: "Customers order from their phone. You see every order live and keep track until it's paid.",
    features: [
      {
        icon: QrCode,
        title: "QR code per table",
        desc: "Each table gets its own code, so every order arrives with its table number.",
      },
      {
        icon: Bell,
        title: "Live order screen",
        desc: "New orders pop up with a sound alert. Move them from confirmed to preparing to completed.",
        growth: true,
      },
      {
        icon: Hash,
        title: "Order tokens",
        desc: "Every order gets a short token, so staff and customers can match orders without confusion.",
        growth: true,
      },
      {
        icon: MessageCircle,
        title: "WhatsApp updates",
        desc: "Customers receive their order details, table number and token on WhatsApp.",
        growth: true,
      },
      {
        icon: ReceiptIndianRupee,
        title: "Counter and takeaway",
        desc: "Add walk-in and takeaway orders yourself and mark orders as paid when customers pay at the counter.",
        growth: true,
      },
      {
        icon: Printer,
        title: "Print a bill",
        desc: "Print a simple receipt-style bill for any order when a customer asks for one.",
        growth: true,
      },
    ],
  },
  {
    eyebrow: "Your brand",
    title: "It should look like your place.",
    sub: "Your name, your logo and your colours, on every menu your customers open.",
    features: [
      {
        icon: Palette,
        title: "Themes and custom colours",
        desc: "Choose from ready-made themes or set your own colours for the public menu.",
        growth: true,
      },
      {
        icon: Image,
        title: "Logo and banner",
        desc: "Add your logo and a cover photo so the menu feels like your cafe, not ours.",
      },
      {
        icon: Share2,
        title: "Social links",
        desc: "Show your Instagram and Facebook pages on your menu so customers can follow you.",
      },
      {
        icon: Download,
        title: "Styled QR downloads",
        desc: "Pick QR colours and sizes, add your logo, and download codes for every table at once.",
      },
      {
        icon: Smartphone,
        title: "No app needed",
        desc: "Customers scan with their phone camera. The menu opens in the browser on any smartphone.",
      },
      {
        icon: BarChart3,
        title: "Simple analytics",
        desc: "See menu scans, your most popular items and how orders change over time.",
        growth: true,
      },
    ],
  },
];

export default function FeaturesPage() {
  useScrollTop();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Header */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black_30%,transparent_75%)] opacity-60 pointer-events-none"
          />
          <div className="relative mx-auto max-w-6xl px-5 md:px-8 pt-28 md:pt-36 pb-16 md:pb-20">
            <Reveal className="max-w-3xl">
              <p className="eyebrow">Features</p>
              <h1 className="mt-4 text-[40px] leading-[1.05] md:text-6xl font-semibold tracking-[-0.03em]">
                Everything a local cafe needs to go digital.
              </h1>
              <p className="mt-5 text-lg md:text-xl text-muted-foreground leading-relaxed max-w-2xl">
                A QR menu you can change any time, ordering from the table, and
                tools to make it look like your place. Features marked{" "}
                <span className="whitespace-nowrap">
                  <GrowthTag />
                </span>{" "}
                are part of the Growth plan.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link href="/auth?mode=register">
                  <Button size="lg" className="w-full sm:w-auto h-12 px-6 text-base group">
                    Start free
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </Link>
                <Link href="/pricing">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto h-12 px-6 text-base">
                    See pricing
                  </Button>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {GROUPS.map((group, gi) => (
          <Section key={group.eyebrow} className={gi % 2 === 0 ? "bg-card/50" : ""}>
            <SectionHeading eyebrow={group.eyebrow} title={group.title} sub={group.sub} />
            <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-px rounded-xl border bg-border overflow-hidden">
              {group.features.map((f) => (
                <div key={f.title} className="bg-card p-6 md:p-7">
                  <div className="flex h-6 items-center justify-between">
                    <f.icon className="h-5 w-5 text-primary" />
                    {f.growth && <GrowthTag />}
                  </div>
                  <h3 className="mt-5 text-base font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-[15px] text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </Section>
        ))}

        {/* CTA */}
        <section className="border-t">
          <div className="mx-auto max-w-6xl px-5 md:px-8 py-16 md:py-24">
            <Reveal>
              <div className="rounded-2xl bg-ink text-ink-foreground px-6 py-12 md:px-14 md:py-16 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
                <div className="max-w-xl">
                  <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">
                    Try it with your own menu.
                  </h2>
                  <p className="mt-3 text-ink-foreground/70 leading-relaxed">
                    Your first month is free. Set up from your phone and see how
                    it works at your tables.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                  <Link href="/auth?mode=register">
                    <Button
                      size="lg"
                      className="w-full sm:w-auto h-12 px-6 text-base bg-ink-foreground text-ink border-ink-foreground hover:bg-ink-foreground/90"
                    >
                      Start free
                    </Button>
                  </Link>
                  <Link href="/demo">
                    <Button
                      size="lg"
                      variant="outline"
                      className="w-full sm:w-auto h-12 px-6 text-base bg-transparent text-ink-foreground [border-color:hsl(var(--ink-foreground)/0.25)] hover:bg-ink-foreground/10 hover:text-ink-foreground"
                    >
                      See a live demo
                    </Button>
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
