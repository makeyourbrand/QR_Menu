import { SitePage, PageHead, CloseCta, SIGN_UP } from "@/components/site";
import { Link } from "wouter";
import {
  QrCode,
  Smartphone,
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
  return (
    <SitePage>
      <PageHead
        eyebrow="Features"
        title="Everything a local cafe needs"
        em="to go digital."
        lead={
          <>
            A QR menu you can change any time, ordering from the table, and tools to make it look like your place. Features marked{" "}
            <span className="tagp">Growth</span> come with the Growth, Scale and Ultra Pro plans.
          </>
        }
      >
        <Link href={SIGN_UP} className="btn p">
          Start free
        </Link>
        <Link href="/pricing" className="btn o">
          See pricing
        </Link>
      </PageHead>

      {GROUPS.map((group, gi) => (
        <section key={group.eyebrow} className={gi % 2 === 0 ? "band white" : "band"}>
          <div className="wrap">
            <div className="sec-h">
              <p className="eyb">{group.eyebrow}</p>
              <h2>{group.title}</h2>
              <p className="lead">{group.sub}</p>
            </div>
            <div className="cards">
              {group.features.map((f, i) => (
                <div key={f.title} className={`card${i % 3 === 1 ? " y" : ""}`}>
                  <span className="ico">
                    <f.icon />
                  </span>
                  <h3>
                    {f.title} {f.growth && <span className="tagp">Growth</span>}
                  </h3>
                  <p>{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      <div style={{ paddingTop: "clamp(72px, 10vw, 128px)" }}>
        <CloseCta title="Try it with" em="your own menu." lead="Your first month is free. Set up from your phone and see how it works at your tables." />
      </div>
    </SitePage>
  );
}
