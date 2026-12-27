// Ultra Pro: guest list, welcome + birthday offers, WhatsApp campaigns (/dashboard/guests).
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cake, Download, Gift, Loader2, Megaphone, MessageSquare, Plus, Send, Trash2, Users } from "lucide-react";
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
  sendCampaign,
  setGuestOptIn,
  type Campaign,
  type UltraSettings,
} from "@/lib/ultra";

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

function CampaignsTab() {
  const { restaurantId, restaurant, role } = useOutlet();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: campaigns = [], isLoading } = useQuery({ queryKey: ["campaigns", restaurantId], queryFn: () => listCampaigns(restaurantId!), enabled: !!restaurantId });
  const { data: guests = [] } = useQuery({ queryKey: ["guests", restaurantId], queryFn: () => listGuests(restaurantId!), enabled: !!restaurantId });
  const audience = guests.filter((g) => g.marketing_opt_in).length;
  const [edit, setEdit] = useState<Partial<Campaign> | null>(null);
  const [confirm, setConfirm] = useState<Campaign | null>(null);
  const IDEAS = [
    { title: "New Year offer", message: `Happy New Year from ${restaurant?.name}! Celebrate with us this week.`, offer_pct: 15 },
    { title: "Christmas offer", message: `Merry Christmas from ${restaurant?.name}! Our festive specials are here.`, offer_pct: 10 },
    { title: "Summer coolers", message: `Beat the heat at ${restaurant?.name}: new shakes and coolers this summer.`, offer_pct: 10 },
  ];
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
        <Button onClick={() => setEdit({ title: "", message: "", offer_pct: 10 })} className="gap-1.5"><Plus className="h-4 w-4" /> New campaign</Button>
        {IDEAS.map((i) => <Button key={i.title} variant="outline" size="sm" onClick={() => setEdit(i)}>{i.title}</Button>)}
        <span className="text-sm text-muted-foreground ml-auto">{audience} guest{audience === 1 ? "" : "s"} will receive it</span>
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
              <p className="text-sm text-muted-foreground mt-1">Write an offer for New Year, Christmas or summer and send it on WhatsApp to every guest who agreed to offers.</p>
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
              <div className="space-y-1"><Label>Message</Label><Textarea rows={3} maxLength={600} value={edit.message ?? ""} onChange={(e) => setEdit({ ...edit, message: e.target.value })} /></div>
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
