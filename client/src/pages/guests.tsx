// Ultra Pro: guest list, welcome + birthday offers, WhatsApp campaigns (/dashboard/guests).
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cake, Download, Gift, Loader2, Megaphone, MessageSquare, Plus, Send, Sparkles, Trash2, Users } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { writeCampaignMessage, type DescriptionLanguage } from "@/lib/ai-assistant";
import { DashboardLayout } from "@/components/layout";
import { UltraGate, useOutlet } from "@/components/ultra/ultra-gate";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  deleteCampaign,
  getSettings,
  listCampaigns,
  listGuests,
  listMessages,
  saveCampaign,
  saveSettings,
  sendBirthdaysNow,
  sendCampaign,
  setGuestOptIn,
  type Campaign,
  type UltraSettings,
} from "@/lib/ultra";

const inDays = (n: number) => {
  const d = new Date(Date.now() + 5.5 * 3600_000);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Ready-made campaigns. Tap one, edit if you like (or let AI rewrite it), save, send.
const TEMPLATES: { emoji: string; title: string; occasion: string; offer_pct: number; days: number; message: (name: string) => string }[] = [
  { emoji: "🎉", title: "New Year", occasion: "New Year celebration offer", offer_pct: 15, days: 7, message: (n) => `Happy New Year from ${n}! 🎉 Start the year with your favourites. Come celebrate with us this week.` },
  { emoji: "🎄", title: "Christmas", occasion: "Christmas festive specials", offer_pct: 10, days: 5, message: (n) => `Merry Christmas from ${n}! 🎄 Our festive treats are ready. Drop in with friends and family.` },
  { emoji: "🪔", title: "Durga Puja", occasion: "Durga Puja (Pujo) pandal-hopping break, Bengali festive mood, 'Shubho Pujo'", offer_pct: 15, days: 6, message: (n) => `Shubho Pujo from ${n}! 🪔 Take a break from pandal hopping and refuel with us all Pujo long.` },
  { emoji: "✨", title: "Diwali", occasion: "Diwali festival of lights celebration", offer_pct: 10, days: 5, message: (n) => `Happy Diwali from ${n}! ✨ Light up the festive days with something delicious from us.` },
  { emoji: "🎨", title: "Holi", occasion: "Holi festival of colours, after-play cool drinks and snacks", offer_pct: 10, days: 3, message: (n) => `Happy Holi from ${n}! 🎨 After the colours, cool off with our drinks and snacks.` },
  { emoji: "🌙", title: "Eid", occasion: "Eid Mubarak festive feast", offer_pct: 10, days: 4, message: (n) => `Eid Mubarak from ${n}! 🌙 Celebrate the feast with your loved ones at our table.` },
  { emoji: "🌸", title: "Poila Boishakh", occasion: "Poila Boishakh, Bengali New Year, 'Shubho Noboborsho'", offer_pct: 15, days: 3, message: (n) => `Shubho Noboborsho from ${n}! 🌸 Begin the Bengali New Year with a treat on us.` },
  { emoji: "❤️", title: "Valentine's Day", occasion: "Valentine's Day for couples and friends", offer_pct: 10, days: 3, message: (n) => `Bring your favourite person to ${n} this Valentine's ❤️ A table for two is waiting.` },
  { emoji: "🌧️", title: "Monsoon", occasion: "monsoon rainy day chai and pakora", offer_pct: 10, days: 14, message: (n) => `Rainy day? 🌧️ Hot chai and crispy pakoras are waiting at ${n}.` },
  { emoji: "☀️", title: "Summer coolers", occasion: "summer heat, shakes and coolers", offer_pct: 10, days: 14, message: (n) => `Beat the heat at ${n} ☀️ Our shakes and coolers are back.` },
  { emoji: "🏏", title: "Match night", occasion: "big cricket match night, watch with friends, snacks", offer_pct: 10, days: 2, message: (n) => `Big match tonight! 🏏 Watch it with your gang at ${n}, snacks are on the way.` },
  { emoji: "👋", title: "We miss you", occasion: "win back guests who haven't visited in a while", offer_pct: 15, days: 10, message: (n) => `We miss you at ${n}! 👋 Come back soon, your favourite is waiting.` },
];

const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
const fmtDob = (d?: string | null) => (d ? new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—");

function daysToBirthday(dob: string | null) {
  if (!dob) return null;
  const now = new Date();
  const b = new Date(dob + "T00:00:00");
  const next = new Date(now.getFullYear(), b.getMonth(), b.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (next < today) next.setFullYear(now.getFullYear() + 1);
  return Math.round((next.getTime() - today.getTime()) / 86400000);
}

function GuestsTab() {
  const { restaurantId, role } = useOutlet();
  const qc = useQueryClient();
  const { data: guests = [], isLoading } = useQuery({ queryKey: ["guests", restaurantId], queryFn: () => listGuests(restaurantId!), enabled: !!restaurantId });
  const [q, setQ] = useState("");
  const shown = guests.filter((g) => !q || (g.name ?? "").toLowerCase().includes(q.toLowerCase()) || g.phone.includes(q.replace(/\D/g, "")));
  const optedIn = guests.filter((g) => g.marketing_opt_in).length;
  const soon = guests.filter((g) => {
    const d = daysToBirthday(g.dob);
    return d !== null && d <= 7;
  }).length;
  const exportCsv = () => {
    const rows = [["Name", "WhatsApp", "Birthday", "Offers on WhatsApp", "Visits", "Joined", "Last visit"]];
    for (const g of guests) rows.push([g.name ?? "", g.phone, g.dob ?? "", g.marketing_opt_in ? "Yes" : "No", String(g.visits), g.joined_at.slice(0, 10), g.last_seen_at.slice(0, 10)]);
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = "guests.csv";
    a.click();
  };
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Guests</p><p className="text-2xl font-semibold">{guests.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Get offers on WhatsApp</p><p className="text-2xl font-semibold">{optedIn}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Birthdays this week</p><p className="text-2xl font-semibold">{soon}</p></CardContent></Card>
      </div>
      <div className="flex gap-2">
        <Input placeholder="Search name or number" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Button variant="outline" onClick={exportCsv} disabled={!guests.length} className="gap-1.5 ml-auto"><Download className="h-4 w-4" /> Download</Button>
      </div>
      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : !guests.length ? (
        <Card><CardContent className="p-8 text-center">
          <Users className="h-10 w-10 mx-auto text-muted-foreground" />
          <p className="mt-3 font-medium">No guests yet</p>
          <p className="text-sm text-muted-foreground mt-1">When guests scan your QR, they are asked to join for a welcome offer. Everyone who joins shows up here.</p>
        </CardContent></Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="p-3 font-medium">Guest</th>
                <th className="p-3 font-medium">Birthday</th>
                <th className="p-3 font-medium">Visits</th>
                <th className="p-3 font-medium">Last visit</th>
                <th className="p-3 font-medium">Offers</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((g) => {
                const d = daysToBirthday(g.dob);
                return (
                  <tr key={g.id} className="border-t">
                    <td className="p-3"><p className="font-medium">{g.name || "—"}</p><p className="text-xs text-muted-foreground">{g.phone}</p></td>
                    <td className="p-3">{fmtDob(g.dob)} {d !== null && d <= 7 && <Badge variant="secondary" className="ml-1">{d === 0 ? "today" : `in ${d}d`}</Badge>}</td>
                    <td className="p-3 tabular-nums">{g.visits}</td>
                    <td className="p-3">{fmtDate(g.last_seen_at)}</td>
                    <td className="p-3">
                      {role === "owner" ? (
                        <Switch checked={g.marketing_opt_in} onCheckedChange={(on) => setGuestOptIn(g.id, on).then(() => qc.invalidateQueries({ queryKey: ["guests", restaurantId] }))} aria-label="Gets offers on WhatsApp" />
                      ) : g.marketing_opt_in ? "Yes" : "No"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">Only guests who ticked "send me offers" get marketing messages. Switch it off here if a guest asks to stop; they can also reply STOP.</p>
    </div>
  );
}

function OffersTab() {
  const { restaurantId, role } = useOutlet();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: s } = useQuery({ queryKey: ["ultra-settings", restaurantId], queryFn: () => getSettings(restaurantId!), enabled: !!restaurantId });
  const [f, setF] = useState<Partial<UltraSettings>>({});
  const v = { ...s, ...f } as UltraSettings;
  const save = useMutation({
    mutationFn: () => saveSettings(restaurantId!, f),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ultra-settings", restaurantId] }); setF({}); toast({ title: "Offers saved" }); },
    onError: (e: any) => toast({ title: "Couldn't save", description: e.message, variant: "destructive" }),
  });
  if (!s) return <Loader2 className="h-5 w-5 animate-spin" />;
  const disabled = role !== "owner";
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Gift className="h-4 w-4 text-primary" /> Welcome offer</CardTitle>
          <CardDescription>Shown on your menu when a guest scans the QR. Joining asks for name, WhatsApp number and birthday.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center justify-between gap-3 text-sm"><span>Ask guests to join on the menu</span><Switch disabled={disabled} checked={v.guest_capture} onCheckedChange={(guest_capture) => setF({ ...f, guest_capture })} /></label>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Discount %</Label><Input disabled={disabled} type="number" min={0} max={90} value={v.welcome_pct} onChange={(e) => setF({ ...f, welcome_pct: +e.target.value })} /></div>
            <div className="space-y-1"><Label>Valid for (days)</Label><Input disabled={disabled} type="number" min={1} max={365} value={v.welcome_valid_days} onChange={(e) => setF({ ...f, welcome_valid_days: +e.target.value })} /></div>
          </div>
          <label className="flex items-start justify-between gap-3 text-sm">
            <span>Usable from their next visit<br /><span className="text-xs text-muted-foreground">Off: the discount also works on the order they are placing now.</span></span>
            <Switch disabled={disabled} checked={v.welcome_next_visit} onCheckedChange={(welcome_next_visit) => setF({ ...f, welcome_next_visit })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Cake className="h-4 w-4 text-primary" /> Birthday offer</CardTitle>
          <CardDescription>Sent on WhatsApp on the morning of a guest's birthday, only to guests who agreed to offers.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Discount %</Label><Input disabled={disabled} type="number" min={0} max={90} value={v.birthday_pct} onChange={(e) => setF({ ...f, birthday_pct: +e.target.value })} /></div>
            <div className="space-y-1"><Label>Valid for (days)</Label><Input disabled={disabled} type="number" min={1} max={60} value={v.birthday_valid_days} onChange={(e) => setF({ ...f, birthday_valid_days: +e.target.value })} /></div>
          </div>
          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <p className="text-xs text-muted-foreground mb-1">Message preview</p>
            Happy birthday, Asha! 🎂 Enjoy {v.birthday_pct}% off at your next visit, valid for {v.birthday_valid_days} days. Just order with this WhatsApp number. Reply STOP to stop offers.
          </div>
          <BirthdayNow off={!v.birthday_pct} />
        </CardContent>
      </Card>
      {role === "owner" && (
        <div className="lg:col-span-2 flex justify-end">
          <Button disabled={!Object.keys(f).length || save.isPending} onClick={() => save.mutate()}>Save offers</Button>
        </div>
      )}
    </div>
  );
}

function BirthdayNow({ off }: { off: boolean }) {
  const { restaurantId, role } = useOutlet();
  const { toast } = useToast();
  const qc = useQueryClient();
  const run = useMutation({
    mutationFn: () => sendBirthdaysNow(restaurantId!),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["messages", restaurantId] });
      toast({
        title: r.sent ? `${r.sent} birthday wish${r.sent === 1 ? "" : "es"} ${r.test_mode ? "logged (test)" : "sent"}` : "No birthdays to wish today",
        description: r.sent && r.test_mode ? "WhatsApp templates are not set up yet, so nothing went out. See the Messages tab." : "Each guest gets one birthday offer a year, so running this again won't send twice.",
      });
    },
    onError: (e: any) => toast({ title: "Couldn't run it", description: e.message, variant: "destructive" }),
  });
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm" data-testid="birthday-auto">
      <span className={off ? "text-muted-foreground" : ""}>
        {off ? "Off: set a discount above 0% to turn it on." : "Automatic: checked every morning at 8:05 am."}
      </span>
      {role === "owner" && !off && (
        <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => run.mutate()} className="gap-1.5">
          {run.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Cake className="h-3.5 w-3.5" />} Send today's wishes now
        </Button>
      )}
    </div>
  );
}

function CampaignsTab() {
  const { restaurantId, restaurant, role } = useOutlet();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: campaigns = [], isLoading } = useQuery({ queryKey: ["campaigns", restaurantId], queryFn: () => listCampaigns(restaurantId!), enabled: !!restaurantId });
  const { data: guests = [] } = useQuery({ queryKey: ["guests", restaurantId], queryFn: () => listGuests(restaurantId!), enabled: !!restaurantId });
  const audience = guests.filter((g) => g.marketing_opt_in).length;
  const [edit, setEdit] = useState<Partial<Campaign> | null>(null);
  const [confirm, setConfirm] = useState<Campaign | null>(null);
  const name = restaurant?.name || "our cafe";
  const [occasion, setOccasion] = useState("");
  const [lang, setLang] = useState<DescriptionLanguage>("en");
  const [writing, setWriting] = useState(false);
  const pickTemplate = (t: (typeof TEMPLATES)[number]) => {
    setOccasion(t.occasion);
    setEdit({ title: `${t.title} offer`, message: t.message(name), offer_pct: t.offer_pct, valid_until: inDays(t.days - 1) });
  };
  const aiWrite = async () => {
    if (!edit) return;
    setWriting(true);
    const text = await writeCampaignMessage({ occasion: occasion || edit.title || "special offer", offerPct: edit.offer_pct ?? 0, language: lang });
    setWriting(false);
    if (text) setEdit((e) => (e ? { ...e, message: text } : e));
    else toast({ title: "AI isn't connected yet", description: "Keep the ready-made text or write your own." });
  };
  const save = useMutation({
    mutationFn: () => saveCampaign(restaurantId!, edit as any),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaigns", restaurantId] }); setEdit(null); },
    onError: (e: any) => toast({ title: "Couldn't save", description: e.message, variant: "destructive" }),
  });
  const send = useMutation({
    mutationFn: (c: Campaign) => sendCampaign(restaurantId!, c.id),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["campaigns", restaurantId] });
      qc.invalidateQueries({ queryKey: ["messages", restaurantId] });
      setConfirm(null);
      toast({ title: r.test_mode ? `Test send: ${r.sent} messages logged` : `Sent to ${r.sent} guests`, description: r.test_mode ? "WhatsApp templates are not set up yet, so nothing went out. See the Messages tab." : undefined });
    },
    onError: (e: any) => toast({ title: "Couldn't send", description: e.message, variant: "destructive" }),
  });
  const preview = (c: Partial<Campaign>) =>
    `${c.message ?? ""}${c.offer_pct ? `\n🎁 ${c.offer_pct}% off your next order${c.valid_until ? ` till ${fmtDate(c.valid_until)}` : ""}. Order with this WhatsApp number.` : ""}\nReply STOP to stop offers.`;
  if (role !== "owner") return <p className="text-sm text-muted-foreground">Only the owner can create and send campaigns.</p>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => { setOccasion(""); setEdit({ title: "", message: "", offer_pct: 10, valid_until: inDays(6) }); }} className="gap-1.5"><Plus className="h-4 w-4" /> New campaign</Button>
        <span className="text-sm text-muted-foreground ml-auto">{audience} guest{audience === 1 ? "" : "s"} will receive it</span>
      </div>
      <div>
        <p className="text-sm font-medium mb-2">Ready-made campaigns</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2" data-testid="campaign-templates">
          {TEMPLATES.map((t) => (
            <button key={t.title} type="button" onClick={() => pickTemplate(t)} className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2.5 text-left text-sm hover:border-primary hover:bg-primary/5 transition-colors">
              <span className="text-xl leading-none">{t.emoji}</span>
              <span className="min-w-0">
                <span className="block font-medium truncate">{t.title}</span>
                <span className="block text-xs text-muted-foreground">{t.offer_pct}% off · {t.days} days</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{c.title}</p>
                  {c.offer_pct ? <Badge variant="secondary">{c.offer_pct}% off</Badge> : null}
                  <Badge variant={c.status === "sent" ? "default" : "outline"}>{c.status === "sent" ? `sent to ${c.sent_count}${c.test_mode ? " (test)" : ""}` : "draft"}</Badge>
                  <span className="text-xs text-muted-foreground ml-auto">{fmtDate(c.sent_at || c.created_at)}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1.5 whitespace-pre-line">{c.message}</p>
                {c.status === "draft" && (
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => setConfirm(c)} disabled={!audience}><Send className="h-3.5 w-3.5 mr-1.5" /> Send</Button>
                    <Button size="sm" variant="outline" onClick={() => setEdit(c)}>Edit</Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteCampaign(c.id).then(() => qc.invalidateQueries({ queryKey: ["campaigns", restaurantId] }))}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          {!campaigns.length && (
            <Card><CardContent className="p-8 text-center">
              <Megaphone className="h-10 w-10 mx-auto text-muted-foreground" />
              <p className="mt-3 font-medium">No campaigns yet</p>
              <p className="text-sm text-muted-foreground mt-1">Pick a ready-made campaign above (New Year, Christmas, Durga Puja…) and send it on WhatsApp to every guest who agreed to offers.</p>
            </CardContent></Card>
          )}
        </div>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{edit?.id ? "Edit campaign" : "New campaign"}</DialogTitle></DialogHeader>
          {edit && (
            <div className="space-y-3">
              <div className="space-y-1"><Label>Name (only you see this)</Label><Input value={edit.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="New Year offer" /></div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Message</Label>
                  <div className="flex items-center gap-1.5">
                    <Select value={lang} onValueChange={(v) => setLang(v as DescriptionLanguage)}>
                      <SelectTrigger className="h-8 w-[100px] text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="hi">हिन्दी</SelectItem>
                        <SelectItem value="bn">বাংলা</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="button" size="sm" variant="outline" className="h-8 gap-1" disabled={writing} onClick={aiWrite}>
                      {writing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} Write with AI
                    </Button>
                  </div>
                </div>
                <Textarea rows={3} maxLength={600} value={edit.message ?? ""} onChange={(e) => setEdit({ ...edit, message: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Discount % (optional)</Label><Input type="number" min={0} max={90} value={edit.offer_pct ?? ""} onChange={(e) => setEdit({ ...edit, offer_pct: e.target.value ? +e.target.value : null })} /></div>
                <div className="space-y-1"><Label>Offer ends</Label><Input type="date" value={edit.valid_until ?? ""} onChange={(e) => setEdit({ ...edit, valid_until: e.target.value || null })} /></div>
              </div>
              <div className="rounded-lg bg-muted/50 p-3 text-sm whitespace-pre-line"><p className="text-xs text-muted-foreground mb-1">Guests will see</p>{preview(edit)}</div>
            </div>
          )}
          <DialogFooter><Button disabled={!edit?.title?.trim() || !edit?.message?.trim() || save.isPending} onClick={() => save.mutate()}>Save draft</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send "{confirm?.title}"?</DialogTitle>
            <DialogDescription>It goes to {audience} guest{audience === 1 ? "" : "s"} on WhatsApp{confirm?.offer_pct ? `, each with a ${confirm.offer_pct}% offer` : ""}. Marketing messages are charged per message by WhatsApp. This can't be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button disabled={send.isPending} onClick={() => confirm && send.mutate(confirm)}>{send.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Send now</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const KIND: Record<string, string> = { birthday: "Birthday offer", campaign: "Campaign", owner_order: "Order alert", daily_brief: "Daily brief", restock: "Supplier order", bot_reply: "Bot reply", bot_in: "Owner message" };
function MessagesTab() {
  const { restaurantId, role } = useOutlet();
  const { data: msgs = [], isLoading } = useQuery({ queryKey: ["messages", restaurantId], queryFn: () => listMessages(restaurantId!), enabled: !!restaurantId && role === "owner" });
  if (role !== "owner") return <p className="text-sm text-muted-foreground">Only the owner can see sent messages.</p>;
  return isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
    <Card className="overflow-hidden">
      <div className="divide-y text-sm">
        {msgs.map((m) => (
          <div key={m.id} className="p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{KIND[m.kind] ?? m.kind}</span>
              <span className="text-muted-foreground">{m.to_phone}</span>
              <Badge variant={m.status === "sent" ? "default" : m.status === "failed" ? "destructive" : "outline"}>{m.status === "test" ? "test (not sent)" : m.status}</Badge>
              <span className="ml-auto text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            {m.body && <p className="mt-1 text-muted-foreground whitespace-pre-line line-clamp-3">{m.body}</p>}
            {m.error && <p className="mt-1 text-xs text-red-600">{m.error}</p>}
          </div>
        ))}
        {!msgs.length && <p className="p-6 text-center text-muted-foreground">No messages yet</p>}
      </div>
    </Card>
  );
}

export default function GuestsPage() {
  return (
    <DashboardLayout title="Guests & Offers" description="Your guest list, welcome and birthday offers, and WhatsApp campaigns">
      <UltraGate feature="Guests & offers" roles={["owner", "manager"]}>
        <Tabs defaultValue="guests">
          <TabsList className="w-full justify-start overflow-x-auto h-auto flex-nowrap">
            <TabsTrigger value="guests" className="gap-1.5"><Users className="h-4 w-4" /> Guests</TabsTrigger>
            <TabsTrigger value="offers" className="gap-1.5"><Gift className="h-4 w-4" /> Offers</TabsTrigger>
            <TabsTrigger value="campaigns" className="gap-1.5"><Megaphone className="h-4 w-4" /> Campaigns</TabsTrigger>
            <TabsTrigger value="messages" className="gap-1.5"><MessageSquare className="h-4 w-4" /> Messages</TabsTrigger>
          </TabsList>
          <TabsContent value="guests" className="mt-4"><GuestsTab /></TabsContent>
          <TabsContent value="offers" className="mt-4"><OffersTab /></TabsContent>
          <TabsContent value="campaigns" className="mt-4"><CampaignsTab /></TabsContent>
          <TabsContent value="messages" className="mt-4"><MessagesTab /></TabsContent>
        </Tabs>
      </UltraGate>
    </DashboardLayout>
  );
}
