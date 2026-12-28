// Ultra Pro: full-screen kitchen display (/dashboard/kitchen).
// Shows only tickets (no prices or phone numbers), reads new tickets aloud, and moves
// tickets New → Preparing → Ready with one tap.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChefHat, Maximize2, Settings2, Volume2, VolumeX, Loader2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import * as api from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { UltraGate, useOutlet } from "@/components/ultra/ultra-gate";
import { onChange } from "@/lib/ultra";

type Ticket = {
  id: string;
  order_token: string;
  table_number: number | null;
  order_type?: string | null;
  status: string;
  customer_notes?: string | null;
  created_at: string;
  updated_at?: string | null;
  order_items: { id: string; product_id: string | null; product_name: string; quantity: number }[];
};

// ------------------------------------------------------------ device settings (kept on this screen only)
type KdsSettings = {
  voice: boolean;
  lang: string; // en-IN | hi-IN | bn-IN
  rate: number;
  repeat: boolean;
  chime: boolean;
  amberMin: number;
  redMin: number;
  stations: string[]; // category ids; empty = everything
};
const DEFAULTS: KdsSettings = { voice: true, lang: "en-IN", rate: 0.95, repeat: false, chime: true, amberMin: 10, redMin: 20, stations: [] };
const KEY = "mab_kds_settings";
function loadSettings(): KdsSettings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) || "{}") as Partial<KdsSettings>) };
  } catch {
    return DEFAULTS;
  }
}

// ------------------------------------------------------------ speech
function pickVoice(lang: string) {
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  return (
    voices.find((v) => v.lang === lang) ||
    voices.find((v) => v.lang.startsWith(lang.slice(0, 2))) ||
    voices.find((v) => v.lang === "en-IN") ||
    voices.find((v) => v.lang.startsWith("en")) ||
    null
  );
}
function chime() {
  try {
    const Ctx = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    const ctx = new Ctx();
    [880, 1175].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      o.type = "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.4);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18);
      o.stop(ctx.currentTime + i * 0.18 + 0.45);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch {}
}
const SPOKEN: Record<string, { newOrder: string; ticket: string; table: string; takeaway: string; note: string }> = {
  "en-IN": { newOrder: "New order", ticket: "Ticket", table: "table", takeaway: "takeaway", note: "Note" },
  "hi-IN": { newOrder: "नया ऑर्डर", ticket: "टिकट", table: "टेबल", takeaway: "पार्सल", note: "नोट" },
  "bn-IN": { newOrder: "নতুন অর্ডার", ticket: "টিকিট", table: "টেবিল", takeaway: "পার্সেল", note: "নোট" },
};
export function ticketSpeech(t: Ticket, lang: string) {
  const w = SPOKEN[lang] ?? SPOKEN["en-IN"];
  const token = (t.order_token || "").split("").join(" ");
  const where = t.table_number ? `${w.table} ${t.table_number}` : w.takeaway;
  const items = t.order_items.map((i) => `${i.quantity} ${i.product_name}`).join(". ");
  const note = t.customer_notes ? `. ${w.note}: ${t.customer_notes}` : "";
  return `${w.newOrder}. ${w.ticket} ${token}, ${where}. ${items}${note}.`;
}

// ------------------------------------------------------------ page
const COLUMNS = [
  { key: "new", title: "New", statuses: ["pending", "confirmed"], next: "preparing", action: "Start" },
  { key: "prep", title: "Preparing", statuses: ["preparing"], next: "completed", action: "Ready" },
  { key: "ready", title: "Ready", statuses: ["completed"], next: null, action: "" },
] as const;

function minutesSince(iso: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
}

function KitchenBoard() {
  const { restaurant, restaurantId } = useOutlet();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [settings, setSettings] = useState<KdsSettings>(loadSettings);
  const [started, setStarted] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const announced = useRef<Set<string> | null>(null);
  const queue = useRef<string[]>([]);
  const speaking = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    window.speechSynthesis?.getVoices?.(); // warm up the voice list
    return () => clearInterval(t);
  }, []);

  const { data: products = [] } = useQuery({
    queryKey: ["products", restaurantId],
    queryFn: () => api.getProducts(restaurantId!),
    enabled: !!restaurantId,
  });
  const { data: categories = [] } = useQuery({
    queryKey: ["categories", restaurantId],
    queryFn: () => api.getCategories(restaurantId!),
    enabled: !!restaurantId,
  });
  const productCat = useMemo(() => new Map(products.map((p: any) => [p.id, p.category_id])), [products]);

  const ticketsQ = useQuery({
    queryKey: ["kitchen", restaurantId],
    enabled: !!restaurantId,
    refetchInterval: 10_000, // safety net if a live update is missed
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<Ticket[]> => {
      const since = new Date(Date.now() - 12 * 3600_000).toISOString();
      const { data, error } = await (supabase as any)
        .from("orders")
        .select("*, order_items(id, product_id, product_name, quantity)")
        .eq("restaurant_id", restaurantId)
        .gte("created_at", since)
        .in("status", ["pending", "confirmed", "preparing", "completed"])
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as Ticket[];
    },
  });

  // Station filter: only the items of the picked categories.
  // A QR order joins the board when the guest's 30-second "add more" window ends.
  const nextReveal = useMemo(() => {
    const times = (ticketsQ.data ?? [])
      .map((t: any) => (t.confirm_at ? new Date(t.confirm_at).getTime() : 0))
      .filter((x) => x > Date.now());
    return times.length ? Math.min(...times) : 0;
  }, [ticketsQ.data, now]);
  useEffect(() => {
    if (!nextReveal) return;
    const t = setTimeout(() => {
      setNow(Date.now());
      qc.invalidateQueries({ queryKey: ["kitchen", restaurantId] });
    }, Math.max(nextReveal - Date.now(), 0) + 300);
    return () => clearTimeout(t);
  }, [nextReveal]);

  const tickets = useMemo(() => {
    const all = (ticketsQ.data ?? []).filter((t: any) => !t.confirm_at || new Date(t.confirm_at).getTime() <= Date.now());
    if (!settings.stations.length) return all;
    return all
      .map((t) => ({ ...t, order_items: t.order_items.filter((i) => settings.stations.includes(productCat.get(i.product_id ?? "") as string)) }))
      .filter((t) => t.order_items.length > 0);
  }, [ticketsQ.data, settings.stations, productCat, now]);

  // ---- speaking
  const speakNext = useCallback(() => {
    if (speaking.current || !queue.current.length) return;
    const text = queue.current.shift()!;
    const synth = window.speechSynthesis;
    if (!synth) return;
    speaking.current = true;
    if (settings.chime) chime();
    const say = (n: number) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = settings.lang;
      const v = pickVoice(settings.lang);
      if (v) u.voice = v;
      u.rate = settings.rate;
      u.onend = u.onerror = () => {
        if (n > 1) setTimeout(() => say(n - 1), 700);
        else {
          speaking.current = false;
          setTimeout(speakNext, 500);
        }
      };
      synth.speak(u);
    };
    setTimeout(() => say(settings.repeat ? 2 : 1), settings.chime ? 650 : 0);
  }, [settings]);

  const announce = useCallback(
    (t: Ticket) => {
      if (!settings.voice || !started || !t.order_items.length) return;
      queue.current.push(ticketSpeech(t, settings.lang));
      speakNext();
    },
    [settings.voice, settings.lang, started, speakNext],
  );

  // New tickets: read aloud once (not the ones already on screen when the page opened).
  useEffect(() => {
    if (!ticketsQ.data) return;
    if (announced.current === null) {
      announced.current = new Set(ticketsQ.data.map((t) => t.id));
      return;
    }
    for (const t of tickets) {
      if (!announced.current.has(t.id) && (t.status === "pending" || t.status === "confirmed") && t.order_items.length) {
        announced.current.add(t.id);
        announce(t);
      }
    }
  }, [tickets, ticketsQ.data, announce]);

  // Live: any change in the orders panel (this device or another) shows here at once.
  useEffect(() => {
    if (!restaurantId) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const refresh = (delay = 0) => {
      clearTimeout(t);
      t = setTimeout(() => qc.invalidateQueries({ queryKey: ["kitchen", restaurantId] }), delay);
    };
    // items land a moment after the order row
    const ch = api.subscribeToOrders(restaurantId, () => refresh(900), () => refresh(300));
    const items = supabase
      .channel(`kitchen-items-${restaurantId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => refresh(300))
      .subscribe();
    const off = onChange("orders", restaurantId, () => refresh(0));
    return () => {
      clearTimeout(t);
      off();
      try {
        supabase.removeChannel(ch as any);
        supabase.removeChannel(items);
      } catch {}
    };
  }, [restaurantId, qc]);

  const move = async (t: Ticket, status: "preparing" | "completed" | "confirmed") => {
    qc.setQueryData<Ticket[]>(["kitchen", restaurantId], (old) => old?.map((o) => (o.id === t.id ? { ...o, status } : o)));
    try {
      await api.updateOrderStatus(t.id, status);
      qc.invalidateQueries({ queryKey: ["orders", restaurantId] });
      qc.invalidateQueries({ queryKey: ["inv-items", restaurantId] });
    } catch (e: any) {
      toast({ title: "Couldn't update the ticket", description: e.message, variant: "destructive" });
      qc.invalidateQueries({ queryKey: ["kitchen", restaurantId] });
    }
  };

  const goFull = () => document.documentElement.requestFullscreen?.().catch(() => {});

  if (!started) {
    return (
      <div className="min-h-screen grid place-items-center bg-zinc-950 text-white p-6">
        <div className="text-center max-w-md">
          <ChefHat className="h-14 w-14 mx-auto text-emerald-400" />
          <h1 className="mt-4 text-2xl font-semibold">{restaurant?.name} · Kitchen screen</h1>
          <p className="mt-2 text-zinc-400">
            Tap start so this screen can play the chime and read new tickets aloud. Keep this screen on in the kitchen.
          </p>
          <Button
            size="lg"
            className="mt-6 h-14 px-10 text-lg bg-emerald-500 hover:bg-emerald-600 text-white"
            onClick={() => {
              setStarted(true);
              // a short silent utterance unlocks speech on phones and tablets
              try {
                const u = new SpeechSynthesisUtterance(" ");
                u.volume = 0;
                window.speechSynthesis?.speak(u);
              } catch {}
              goFull();
            }}
          >
            Start kitchen screen
          </Button>
          <div className="mt-4">
            <Link href="/dashboard" className="text-sm text-zinc-400 underline">
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="flex items-center gap-2 px-3 sm:px-5 h-14 border-b border-zinc-800 shrink-0">
        <Button asChild variant="ghost" size="icon" className="text-zinc-300 hover:bg-zinc-800 hover:text-white" aria-label="Back">
          <Link href="/dashboard">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <ChefHat className="h-5 w-5 text-emerald-400" />
        <span className="font-semibold truncate">{restaurant?.name}</span>
        <span className="ml-2 text-zinc-400 text-sm tabular-nums hidden sm:inline">
          {new Date(now).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className={`gap-1.5 ${settings.voice ? "text-emerald-400" : "text-zinc-400"} hover:bg-zinc-800`}
            onClick={() => setSettings((s) => ({ ...s, voice: !s.voice }))}
            aria-pressed={settings.voice}
          >
            {settings.voice ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span className="hidden sm:inline">{settings.voice ? "Read aloud on" : "Read aloud off"}</span>
          </Button>
          <Button variant="ghost" size="icon" className="text-zinc-300 hover:bg-zinc-800 hidden sm:inline-flex" onClick={goFull} aria-label="Full screen">
            <Maximize2 className="h-4 w-4" />
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-zinc-300 hover:bg-zinc-800" aria-label="Screen settings">
                <Settings2 className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent className="overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Kitchen screen settings</SheetTitle>
              </SheetHeader>
              <p className="text-xs text-muted-foreground mt-1">Saved on this device only.</p>
              <div className="mt-6 space-y-6">
                <div className="flex items-center justify-between">
                  <Label htmlFor="v">Read new tickets aloud</Label>
                  <Switch id="v" checked={settings.voice} onCheckedChange={(voice) => setSettings((s) => ({ ...s, voice }))} />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="c">Chime before reading</Label>
                  <Switch id="c" checked={settings.chime} onCheckedChange={(chime) => setSettings((s) => ({ ...s, chime }))} />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="r">Read each ticket twice</Label>
                  <Switch id="r" checked={settings.repeat} onCheckedChange={(repeat) => setSettings((s) => ({ ...s, repeat }))} />
                </div>
                <div className="space-y-2">
                  <Label>Language</Label>
                  <Select value={settings.lang} onValueChange={(lang) => setSettings((s) => ({ ...s, lang }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en-IN">English</SelectItem>
                      <SelectItem value="hi-IN">Hindi</SelectItem>
                      <SelectItem value="bn-IN">Bengali</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">Uses the voices installed on this device. Dish names are read as written on the menu.</p>
                </div>
                <div className="space-y-2">
                  <Label>Reading speed</Label>
                  <Slider min={0.7} max={1.3} step={0.05} value={[settings.rate]} onValueChange={([rate]) => setSettings((s) => ({ ...s, rate }))} />
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    queue.current.push(
                      ticketSpeech(
                        {
                          id: "test",
                          order_token: "A7K3",
                          table_number: 4,
                          status: "pending",
                          created_at: new Date().toISOString(),
                          order_items: [
                            { id: "1", product_id: null, product_name: "chicken fried rice", quantity: 2 },
                            { id: "2", product_id: null, product_name: "chicken biryani", quantity: 1 },
                            { id: "3", product_id: null, product_name: "butter chicken masala", quantity: 1 },
                          ],
                        },
                        settings.lang,
                      ),
                    );
                    speakNext();
                  }}
                >
                  <Volume2 className="h-4 w-4 mr-2" /> Play a test ticket
                </Button>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Amber after (min)</Label>
                    <input
                      type="number"
                      min={1}
                      className="w-full h-9 rounded-md border bg-background px-2 text-sm"
                      value={settings.amberMin}
                      onChange={(e) => setSettings((s) => ({ ...s, amberMin: Math.max(1, +e.target.value || 10) }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Red after (min)</Label>
                    <input
                      type="number"
                      min={2}
                      className="w-full h-9 rounded-md border bg-background px-2 text-sm"
                      value={settings.redMin}
                      onChange={(e) => setSettings((s) => ({ ...s, redMin: Math.max(2, +e.target.value || 20) }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Station: show only these categories</Label>
                  <p className="text-xs text-muted-foreground">Leave all unticked to show every item. Useful for a separate bar or tandoor screen.</p>
                  <div className="space-y-2 max-h-56 overflow-y-auto rounded-md border p-3">
                    {categories.map((c: any) => (
                      <label key={c.id} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={settings.stations.includes(c.id)}
                          onCheckedChange={(on) =>
                            setSettings((s) => ({ ...s, stations: on ? [...s.stations, c.id] : s.stations.filter((x) => x !== c.id) }))
                          }
                        />
                        {c.name}
                      </label>
                    ))}
                    {!categories.length && <p className="text-xs text-muted-foreground">No categories yet.</p>}
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {ticketsQ.isLoading ? (
        <div className="flex-1 grid place-items-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 p-3 sm:p-4 min-h-0">
          {COLUMNS.map((col) => {
            let list = tickets.filter((t) => (col.statuses as readonly string[]).includes(t.status) && !hidden.has(t.id));
            if (col.key === "ready") {
              // Ready: the last 30 minutes, newest first
              list = list.filter((t) => minutesSince(t.updated_at || t.created_at, now) <= 30).reverse();
            }
            return (
              <section key={col.key} className="flex flex-col min-h-0 rounded-xl bg-zinc-900/60 border border-zinc-800">
                <h2 className="flex items-center justify-between px-4 h-11 text-sm font-semibold uppercase tracking-wide text-zinc-300 border-b border-zinc-800">
                  {col.title}
                  <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs tabular-nums">{list.length}</span>
                </h2>
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
                  {list.map((t) => {
                    const age = minutesSince(t.created_at, now);
                    const tone =
                      col.key === "ready"
                        ? "border-zinc-700"
                        : age >= settings.redMin
                          ? "border-red-500 bg-red-500/10"
                          : age >= settings.amberMin
                            ? "border-amber-400 bg-amber-400/10"
                            : "border-emerald-500/60";
                    return (
                      <article key={t.id} className={`rounded-lg border-2 ${tone} bg-zinc-900 p-3`}>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-xl font-bold tracking-wider">#{t.order_token}</span>
                          <span className="text-sm font-semibold">{t.table_number ? `Table ${t.table_number}` : "Takeaway"}</span>
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                          {age === 0 ? "just now" : `${age} min ago`}
                          {t.status === "pending" && <span className="ml-2 rounded bg-sky-500/20 text-sky-300 px-1.5 py-0.5">not accepted yet</span>}
                        </div>
                        <ul className="mt-2.5 space-y-1">
                          {t.order_items.map((i) => (
                            <li key={i.id} className="flex gap-2 text-base leading-snug">
                              <span className="font-bold tabular-nums min-w-7">{i.quantity}×</span>
                              <span>{i.product_name}</span>
                            </li>
                          ))}
                        </ul>
                        {t.customer_notes && <p className="mt-2 rounded bg-amber-400/15 text-amber-200 text-sm px-2 py-1">Note: {t.customer_notes}</p>}
                        <div className="mt-3 flex gap-2">
                          {col.next ? (
                            <Button className="flex-1 h-11 text-base bg-emerald-600 hover:bg-emerald-500 text-white" onClick={() => move(t, col.next!)}>
                              {col.action}
                            </Button>
                          ) : (
                            <Button variant="outline" className="flex-1 h-10 border-zinc-700 bg-transparent text-zinc-200 hover:bg-zinc-800" onClick={() => setHidden((h) => new Set(h).add(t.id))}>
                              Served · hide
                            </Button>
                          )}
                          {col.key !== "new" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-10 w-10 text-zinc-400 hover:bg-zinc-800"
                              aria-label="Move back"
                              onClick={() => move(t, col.key === "prep" ? "confirmed" : "preparing")}
                            >
                              <Undo2 className="h-4 w-4" />
                            </Button>
                          )}
                          {col.key === "new" && settings.voice && (
                            <Button variant="ghost" size="icon" className="h-11 w-11 text-zinc-400 hover:bg-zinc-800" aria-label="Read again" onClick={() => { queue.current.push(ticketSpeech(t, settings.lang)); speakNext(); }}>
                              <Volume2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                  {!list.length && <p className="text-center text-sm text-zinc-500 py-10">No tickets</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function KitchenPage() {
  const { isLoading, isUltra } = useOutlet();
  if (isLoading || !isUltra) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-8 max-w-3xl mx-auto">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Link>
        <UltraGate feature="The kitchen screen">{null}</UltraGate>
      </div>
    );
  }
  return <KitchenBoard />;
}
