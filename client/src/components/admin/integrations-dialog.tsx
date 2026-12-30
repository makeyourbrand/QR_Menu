// Admin only: connect a restaurant's own Razorpay account (guests pay the restaurant directly)
// and its own WhatsApp number (bills, birthday and offer messages to guests come from it).
// Secrets are write-only: once saved they are never shown again; leave a box blank to keep it.
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import * as api from "@/lib/api";

const GUEST_TEMPLATES: { kind: string; label: string; vars: string }[] = [
  { kind: "order_bill", label: "Order bill with items", vars: "name, restaurant, order no., table, items, total" },
  { kind: "order_confirm", label: "Order bill (old, no items)", vars: "name, restaurant, token, table, total" },
  { kind: "payment_receipt", label: "Payment receipt", vars: "name, amount, restaurant, token, payment ref" },
  { kind: "birthday", label: "Birthday offer", vars: "name, restaurant, %, valid till, code" },
  { kind: "welcome", label: "Welcome offer", vars: "name, restaurant, %, dates, code" },
  { kind: "campaign", label: "Campaign", vars: "restaurant, message, offer line with code" },
  { kind: "restock", label: "Supplier order", vars: "supplier, restaurant, items" },
];

export function IntegrationsDialog({ restaurant, onClose }: { restaurant: { id: string; name: string } | null; onClose: () => void }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const rid = restaurant?.id;
  const { data, isLoading, error } = useQuery({ queryKey: ["integrations", rid], queryFn: () => api.adminGetIntegrations(rid!), enabled: !!rid, retry: false });

  // payments
  const [keyId, setKeyId] = useState("");
  const [secret, setSecret] = useState("");
  const [payOn, setPayOn] = useState(true);
  // whatsapp
  const [provider, setProvider] = useState<"none" | "authkey" | "meta">("none");
  const [display, setDisplay] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [phoneId, setPhoneId] = useState("");
  const [token, setToken] = useState("");
  const [lang, setLang] = useState("en");
  const [ids, setIds] = useState<Record<string, string>>({});
  const [waOn, setWaOn] = useState(true);

  useEffect(() => {
    if (!data) return;
    setKeyId(data.payments?.key_id ?? "");
    setPayOn(data.payments?.enabled ?? true);
    setSecret("");
    const c = data.whatsapp?.config ?? {};
    setProvider(c.provider ?? "none");
    setDisplay(data.whatsapp?.display_number ?? "");
    setPhoneId(c.phone_number_id ?? "");
    setLang(c.lang ?? "en");
    setIds((c.provider === "meta" ? c.templates : c.wids) ?? {});
    setWaOn(data.whatsapp?.enabled ?? true);
    setApiKey("");
    setToken("");
  }, [data]);

  const savePay = useMutation({
    mutationFn: () => api.adminSetPaymentAccount(rid!, keyId.trim(), secret.trim(), payOn),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["integrations", rid] });
      toast({ title: keyId.trim() ? "Online payments saved" : "Online payments removed" });
    },
    onError: (e: any) => toast({ title: "Couldn't save", description: e.message, variant: "destructive" }),
  });
  const saveWa = useMutation({
    mutationFn: () => {
      const clean = Object.fromEntries(Object.entries(ids).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
      const config =
        provider === "none"
          ? null
          : provider === "authkey"
            ? { provider, api_key: apiKey.trim(), wids: clean }
            : { provider, phone_number_id: phoneId.trim(), token: token.trim(), templates: clean, lang: lang.trim() || "en" };
      return api.adminSetWaSender(rid!, display, config, waOn);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["integrations", rid] });
      toast({ title: provider === "none" ? "Using the company WhatsApp number" : "WhatsApp number saved" });
    },
    onError: (e: any) => toast({ title: "Couldn't save", description: e.message, variant: "destructive" }),
  });

  return (
    <Dialog open={!!restaurant} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Payments & WhatsApp · {restaurant?.name}</DialogTitle>
          <DialogDescription>Keys are saved on the server and never shown again. Leave a secret box blank to keep the saved one.</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : error ? (
          <p className="text-sm text-destructive">{(error as Error).message}</p>
        ) : (
          <div className="space-y-6">
            <section className="space-y-3">
              <h3 className="font-semibold">Online payment on the QR menu (Razorpay)</h3>
              <p className="text-xs text-muted-foreground">The restaurant's own Razorpay account, so guest payments go straight to the restaurant. Razorpay Dashboard → Account & Settings → API Keys.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label>Key ID</Label><Input value={keyId} onChange={(e) => setKeyId(e.target.value)} placeholder="rzp_live_…" /></div>
                <div className="space-y-1">
                  <Label>Key Secret {data?.payments?.secret_saved && <span className="text-xs text-green-700">(saved)</span>}</Label>
                  <Input type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder={data?.payments?.secret_saved ? "•••••• (leave blank to keep)" : "Key secret"} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm"><Switch checked={payOn} onCheckedChange={setPayOn} /> Guests can pay online</label>
              <div className="flex justify-end gap-2">
                {data?.payments && (
                  <Button variant="ghost" className="text-destructive" onClick={() => api.adminSetPaymentAccount(rid!, "", "", false).then(() => { qc.invalidateQueries({ queryKey: ["integrations", rid] }); toast({ title: "Online payments removed" }); }).catch((e) => toast({ title: "Couldn't remove", description: e.message, variant: "destructive" }))}>Remove</Button>
                )}
                <Button disabled={savePay.isPending || !keyId.trim()} onClick={() => savePay.mutate()}>{savePay.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save payments</Button>
              </div>
            </section>

            <section className="space-y-3 border-t pt-5">
              <h3 className="font-semibold">Restaurant's WhatsApp number (messages to guests)</h3>
              <p className="text-xs text-muted-foreground">Bills, receipts, birthday and offer codes go from this number. If it's not set (or a template is missing), they go from the company number. Owner alerts always come from the company number.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Provider</Label>
                  <Select value={provider} onValueChange={(v) => setProvider(v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Not connected (use company number)</SelectItem>
                      <SelectItem value="authkey">Authkey</SelectItem>
                      <SelectItem value="meta">Meta WhatsApp Cloud API</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>Number (for your reference)</Label><Input value={display} onChange={(e) => setDisplay(e.target.value)} placeholder="+91 98765 43210" /></div>
              </div>
              {provider === "authkey" && (
                <div className="space-y-1">
                  <Label>Authkey API key {data?.whatsapp?.api_key_saved && <span className="text-xs text-green-700">(saved)</span>}</Label>
                  <Input type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Blank = use the company Authkey account" />
                </div>
              )}
              {provider === "meta" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1"><Label>Phone number ID</Label><Input value={phoneId} onChange={(e) => setPhoneId(e.target.value)} /></div>
                  <div className="space-y-1"><Label>Template language</Label><Input value={lang} onChange={(e) => setLang(e.target.value)} placeholder="en" /></div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Access token {data?.whatsapp?.token_saved && <span className="text-xs text-green-700">(saved)</span>}</Label>
                    <Input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Blank = use the company token" />
                  </div>
                </div>
              )}
              {provider !== "none" && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">{provider === "authkey" ? "Template IDs (wid)" : "Template names"}</p>
                  {GUEST_TEMPLATES.map((t) => (
                    <div key={t.kind} className="grid grid-cols-[130px_1fr] items-center gap-2">
                      <Label className="text-xs">{t.label}</Label>
                      <Input className="h-8" value={ids[t.kind] ?? ""} onChange={(e) => setIds({ ...ids, [t.kind]: e.target.value })} placeholder={t.vars} />
                    </div>
                  ))}
                </div>
              )}
              <label className="flex items-center gap-2 text-sm"><Switch checked={waOn} onCheckedChange={setWaOn} /> Use this number</label>
              <div className="flex justify-end">
                <Button disabled={saveWa.isPending || (provider === "meta" && !phoneId.trim())} onClick={() => saveWa.mutate()}>{saveWa.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save WhatsApp</Button>
              </div>
            </section>
          </div>
        )}
        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
