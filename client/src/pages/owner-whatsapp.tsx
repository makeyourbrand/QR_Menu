// Ultra Pro: the owner's WhatsApp — order alerts, day off, daily brief and the chat bot (/dashboard/whatsapp).
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellOff, Bot, Loader2, MessageCircle, Send, Sun } from "lucide-react";
import { DashboardLayout } from "@/components/layout";
import { UltraGate, useOutlet } from "@/components/ultra/ultra-gate";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { askOwnerBot, cleanPhone, getSettings, saveSettings, sendTestOwnerMessage, type UltraSettings } from "@/lib/ultra";

function endOfTodayIST() {
  const now = new Date();
  const ist = new Date(now.getTime() + 330 * 60000);
  ist.setUTCHours(23, 59, 59, 0);
  return new Date(ist.getTime() - 330 * 60000).toISOString();
}

function BotChat() {
  const { restaurantId } = useOutlet();
  const [msgs, setMsgs] = useState<{ from: "me" | "bot"; text: string }[]>([
    { from: "bot", text: "Hi! Ask me about today's sales, top or lowest sellers, low stock, or say pause alerts / resume alerts. Type help for everything I can do." },
  ]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [msgs]);
  const ask = useMutation({
    mutationFn: (t: string) => askOwnerBot(restaurantId!, t),
    onSuccess: (r) => setMsgs((m) => [...m, { from: "bot", text: r.reply }]),
    onError: (e: any) => setMsgs((m) => [...m, { from: "bot", text: `⚠️ ${e.message}` }]),
  });
  const send = (t: string) => {
    if (!t.trim()) return;
    setMsgs((m) => [...m, { from: "me", text: t.trim() }]);
    setText("");
    ask.mutate(t.trim());
  };
  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2"><Bot className="h-4 w-4 text-primary" /> Try the bot</CardTitle>
        <CardDescription>This is exactly what you'll get when you message the restaurant's WhatsApp number from your phone.</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="h-80 overflow-y-auto bg-[#efeae2] dark:bg-zinc-900 p-3 space-y-2">
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.from === "me" ? "justify-end" : ""}`}>
              <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm shadow-sm whitespace-pre-line ${m.from === "me" ? "bg-[#d9fdd3] dark:bg-emerald-900 text-zinc-900 dark:text-zinc-100" : "bg-white dark:bg-zinc-800"}`}>{m.text}</div>
            </div>
          ))}
          {ask.isPending && <div className="text-xs text-muted-foreground">typing…</div>}
          <div ref={end} />
        </div>
        <div className="flex flex-wrap gap-1.5 p-3 border-t">
          {["today", "top items", "lowest items", "low stock", "pause alerts", "resume alerts"].map((q) => (
            <Button key={q} size="sm" variant="outline" className="h-7 text-xs" onClick={() => send(q)}>{q}</Button>
          ))}
        </div>
        <form className="flex gap-2 p-3 pt-0" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask anything, e.g. how was last Sunday?" />
          <Button type="submit" size="icon" disabled={ask.isPending} aria-label="Send"><Send className="h-4 w-4" /></Button>
        </form>
      </CardContent>
    </Card>
  );
}

function Settings() {
  const { restaurantId } = useOutlet();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: s } = useQuery({ queryKey: ["ultra-settings", restaurantId], queryFn: () => getSettings(restaurantId!), enabled: !!restaurantId });
  const [f, setF] = useState<Partial<UltraSettings>>({});
  const v = { ...s, ...f } as UltraSettings;
  const save = useMutation({
    mutationFn: (patch: Partial<UltraSettings>) => saveSettings(restaurantId!, patch),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ultra-settings", restaurantId] }); setF({}); toast({ title: "Saved" }); },
    onError: (e: any) => toast({ title: "Couldn't save", description: e.message, variant: "destructive" }),
  });
  const test = useMutation({
    mutationFn: (kind: "order" | "brief") => sendTestOwnerMessage(restaurantId!, kind),
    onSuccess: (r) => toast({ title: r.status === "sent" ? "Sent to your WhatsApp" : "Test only: not sent", description: r.status === "sent" ? undefined : r.body.slice(0, 220) }),
    onError: (e: any) => toast({ title: "Couldn't send", description: e.message, variant: "destructive" }),
  });
  if (!s) return <Loader2 className="h-5 w-5 animate-spin" />;
  const paused = v.alerts_paused_until && new Date(v.alerts_paused_until).getTime() > Date.now();
  const phoneOk = !!cleanPhone(v.owner_whatsapp ?? "");
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><MessageCircle className="h-4 w-4 text-primary" /> Your WhatsApp number</CardTitle>
          <CardDescription>Order alerts and the daily brief go here, and the bot answers only this number.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Input inputMode="tel" value={v.owner_whatsapp ?? ""} onChange={(e) => setF({ ...f, owner_whatsapp: e.target.value })} placeholder="98765 43210" className="max-w-xs" />
          <Button disabled={f.owner_whatsapp === undefined || (!!f.owner_whatsapp && !cleanPhone(f.owner_whatsapp)) || save.isPending} onClick={() => save.mutate({ owner_whatsapp: cleanPhone(f.owner_whatsapp ?? "") || null })}>Save</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">What to send me on WhatsApp</CardTitle><CardDescription>These come from the Make a Brand WhatsApp number. You always see orders and payments in the app.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center justify-between gap-3 text-sm font-medium" data-testid="wa-master"><span>WhatsApp alerts</span><Switch checked={v.whatsapp_alerts !== false} onCheckedChange={(whatsapp_alerts) => save.mutate({ whatsapp_alerts })} /></label>
          <div className={`space-y-3 border-l-2 pl-3 ${v.whatsapp_alerts === false ? "opacity-50 pointer-events-none" : ""}`}>
            <label className="flex items-center justify-between gap-3 text-sm"><span>New orders <span className="block text-xs text-muted-foreground">Table, items and total</span></span><Switch checked={v.order_alerts} onCheckedChange={(order_alerts) => save.mutate({ order_alerts })} /></label>
            <label className="flex items-center justify-between gap-3 text-sm"><span>Online payments <span className="block text-xs text-muted-foreground">When a guest pays on the QR menu</span></span><Switch checked={v.payment_alerts !== false} onCheckedChange={(payment_alerts) => save.mutate({ payment_alerts })} /></label>
            <label className="flex items-center justify-between gap-3 text-sm"><span>Low stock <span className="block text-xs text-muted-foreground">When an item runs low after orders</span></span><Switch checked={v.stock_alerts !== false} onCheckedChange={(stock_alerts) => save.mutate({ stock_alerts })} /></label>
            <label className="flex items-center justify-between gap-3 text-sm"><span>Daily brief <span className="block text-xs text-muted-foreground">Time is set below</span></span><Switch checked={v.daily_brief} onCheckedChange={(daily_brief) => save.mutate({ daily_brief })} /></label>
          </div>
          <div className="rounded-lg border p-3 space-y-2">
            <p className="text-sm font-medium flex items-center gap-2"><BellOff className="h-4 w-4" /> Day off</p>
            {paused ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>Paused until {new Date(v.alerts_paused_until!).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                <Button size="sm" variant="outline" onClick={() => save.mutate({ alerts_paused_until: null })}>Resume now</Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => save.mutate({ alerts_paused_until: endOfTodayIST() })}>Pause for today</Button>
                <Input type="date" className="w-auto h-9" min={new Date().toISOString().slice(0, 10)} onChange={(e) => e.target.value && save.mutate({ alerts_paused_until: new Date(e.target.value + "T23:59:59+05:30").toISOString() })} aria-label="Pause until date" />
              </div>
            )}
            <p className="text-xs text-muted-foreground">Your manager still gets every order in the app. You can also send "pause alerts" or "resume alerts" to the bot.</p>
          </div>
          <Button variant="outline" size="sm" disabled={!phoneOk || test.isPending} onClick={() => test.mutate("order")}>Send me a test alert</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Sun className="h-4 w-4 text-primary" /> Daily brief</CardTitle><CardDescription>Yesterday's sales, best and slowest sellers, and low stock, every morning.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center justify-between gap-3 text-sm"><span>Send the daily brief</span><Switch checked={v.daily_brief} onCheckedChange={(daily_brief) => save.mutate({ daily_brief })} /></label>
          <div className="flex items-center gap-2 text-sm">
            <span>Time</span>
            <Select value={String(v.daily_brief_hour)} onValueChange={(h) => save.mutate({ daily_brief_hour: +h })}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>{Array.from({ length: 24 }, (_, h) => <SelectItem key={h} value={String(h)}>{new Date(2000, 0, 1, h).toLocaleTimeString("en-IN", { hour: "numeric" })}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Button variant="outline" size="sm" disabled={!phoneOk || test.isPending} onClick={() => test.mutate("brief")}>Send me today's brief</Button>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <label className="flex items-center justify-between gap-3 text-sm"><span>Let me chat with the bot on WhatsApp</span><Switch checked={v.bot_enabled} onCheckedChange={(bot_enabled) => save.mutate({ bot_enabled })} /></label>
        </CardContent>
      </Card>
    </div>
  );
}

export default function OwnerWhatsappPage() {
  return (
    <DashboardLayout title="Owner WhatsApp" description="Order alerts, a daily brief and a bot you can ask about your restaurant">
      <UltraGate feature="Owner WhatsApp" roles={["owner"]}>
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 p-3 text-sm text-amber-900 dark:text-amber-200 mb-4">
          WhatsApp sending is in test mode until message templates are approved. Messages are logged under Guests & Offers → Messages instead of being sent.
        </div>
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          <Settings />
          <BotChat />
        </div>
      </UltraGate>
    </DashboardLayout>
  );
}
