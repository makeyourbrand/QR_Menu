import { scrollToEl } from "@/lib/smooth-scroll";
import { Link } from "wouter";
import { useState } from "react";
import { SitePage, SIGN_UP } from "@/components/site";
import { usePwaInstall, type Platform } from "@/lib/pwa";
import { Smartphone, Monitor, Bell, RefreshCw, Zap, HardDrive, Download, Check, Share, PlusSquare, MoreVertical } from "lucide-react";

const STEPS: { key: Platform; title: string; browser: string; icon: typeof Smartphone; steps: React.ReactNode[] }[] = [
  {
    key: "android",
    title: "Android phone or tablet",
    browser: "Use Chrome",
    icon: Smartphone,
    steps: [
      <>Open <b>makeabrand.in/download</b> in Chrome.</>,
      <>Tap <b>Install the app</b> on this page.</>,
      <>
        Or tap the <MoreVertical className="ii" /> menu, then <b>Install app</b> (or <b>Add to Home screen</b>).
      </>,
      <>Open <b>Make a Brand</b> from your home screen and sign in.</>,
    ],
  },
  {
    key: "ios",
    title: "iPhone or iPad",
    browser: "Use Safari",
    icon: Smartphone,
    steps: [
      <>Open <b>makeabrand.in/download</b> in Safari.</>,
      <>
        Tap the <b>Share</b> button <Share className="ii" /> at the bottom of the screen.
      </>,
      <>
        Scroll down and tap <b>Add to Home Screen</b> <PlusSquare className="ii" />, then <b>Add</b>.
      </>,
      <>Open <b>Make a Brand</b> from your home screen and sign in.</>,
    ],
  },
  {
    key: "desktop",
    title: "Windows or Mac",
    browser: "Use Chrome or Edge",
    icon: Monitor,
    steps: [
      <>Open <b>makeabrand.in/download</b> in Chrome or Microsoft Edge.</>,
      <>Click <b>Install the app</b> on this page.</>,
      <>
        Or click the install icon <Download className="ii" /> at the right end of the address bar.
      </>,
      <>The app gets its own window, a desktop shortcut and a taskbar or Dock icon.</>,
    ],
  },
];

const PERKS = [
  { icon: Zap, title: "Opens like an app", desc: "Full screen, its own icon, straight into your dashboard. No browser tabs to hunt for." },
  { icon: Bell, title: "Made for the counter", desc: "Keep the order board open on a phone or tablet and hear the alert when an order comes in.", c: "y" },
  { icon: RefreshCw, title: "Always up to date", desc: "Every improvement reaches you automatically. Nothing to update, ever.", c: "r" },
  { icon: HardDrive, title: "Tiny download", desc: "Takes a fraction of the space of a normal app. No app store account needed." },
];

const FAQ: [string, string][] = [
  ["Is the app free?", "Yes. The app is included in every plan, including the free first month. It is the same Make a Brand you use on the website."],
  ["Is it on the Play Store or App Store?", "Not yet. You install it straight from this page. It is safe, needs no app store account and updates itself."],
  ["Can my staff use it too?", "Yes. Install it on any phone, tablet or laptop at the counter and sign in with your restaurant account."],
  ["How do I remove it?", "Like any app: long-press the icon and choose Remove or Uninstall. On a computer, open the app's menu and choose Uninstall."],
];

export default function DownloadPage() {
  const { platform, canPrompt, installed, install } = usePwaInstall();
  const [msg, setMsg] = useState<string | null>(null);

  const scrollToSteps = () => { const el = document.getElementById(`steps-${platform}`); if (el) scrollToEl(el); };

  const onInstall = async () => {
    const r = await install();
    if (r === "accepted") setMsg("Installed. Look for Make a Brand on your home screen or desktop.");
    else if (r === "dismissed") setMsg("No problem. You can install it any time from this page.");
    else scrollToSteps();
  };

  let primary: React.ReactNode;
  if (installed) {
    primary = (
      <Link href="/dashboard" className="btn p">
        <Check style={{ width: 18, height: 18 }} /> Open the app
      </Link>
    );
  } else if (canPrompt) {
    primary = (
      <button type="button" className="btn p" onClick={onInstall}>
        <Download style={{ width: 18, height: 18 }} /> Install the app
      </button>
    );
  } else {
    primary = (
      <button type="button" className="btn p" onClick={scrollToSteps}>
        <Download style={{ width: 18, height: 18 }} /> {platform === "ios" ? "How to install on iPhone" : "How to install"}
      </button>
    );
  }

  return (
    <SitePage>
      <section className="pg-head dl-head">
        <div className="wrap dl-hero">
          <div>
            <p className="eyb">Get the app</p>
            <h1>
              Make a Brand, <em className="s">on your home screen.</em>
            </h1>
            <p className="lead">
              Install the app on your phone, tablet or laptop. It opens full screen with its own icon, straight into your orders. No app
              store, nothing to update.
            </p>
            <div className="btns">
              {primary}
              <Link href={SIGN_UP} className="btn o">
                Create a free account
              </Link>
            </div>
            <p className="micro" aria-live="polite">
              {msg ??
                (installed
                  ? "You already have the app installed on this device."
                  : "Free with every plan · Android, iPhone, iPad, Windows and Mac")}
            </p>
          </div>

          <div className="dl-card" aria-hidden="true">
            <img src="/icons/icon-512.png" alt="" />
            <b>Make a Brand</b>
            <span>QR menus &amp; orders</span>
            <div className="dl-meta">
              <div>
                <b>Free</b>
                <small>with every plan</small>
              </div>
              <div>
                <b>&lt; 1 MB</b>
                <small>to install</small>
              </div>
              <div>
                <b>Any</b>
                <small>phone or PC</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="band white">
        <div className="wrap">
          <div className="sec-h">
            <p className="eyb">How to install</p>
            <h2>
              Takes about <em className="s">twenty seconds.</em>
            </h2>
            <p className="lead">Pick your device. We've highlighted the one you're using now.</p>
          </div>
          <div className="cards">
            {STEPS.map((s) => (
              <div key={s.key} id={`steps-${s.key}`} className={`card dl-steps${s.key === platform ? " mine" : ""}`}>
                {s.key === platform && <span className="badge">Your device</span>}
                <span className="ico">
                  <s.icon />
                </span>
                <h3>{s.title}</h3>
                <p className="dl-br">{s.browser}</p>
                <ol>
                  {s.steps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="sec-h">
            <p className="eyb">Why install it</p>
            <h2>
              Your cafe, <em className="s">one tap away.</em>
            </h2>
          </div>
          <div className="cards four">
            {PERKS.map(({ icon: Icon, title, desc, c }) => (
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

      <section className="band white">
        <div className="wrap fq">
          <div>
            <p className="eyb">FAQ</p>
            <h2>
              App <em className="s">questions.</em>
            </h2>
            <div className="contact">
              <p>Stuck installing?</p>
              <Link href="/contact?call=1" className="btn o">
                Book a call with our team
              </Link>
            </div>
          </div>
          <div>
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </SitePage>
  );
}
