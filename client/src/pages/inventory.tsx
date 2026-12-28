// Ultra Pro: inventory (/dashboard/inventory).
// Stock with daily needs, voice dictation, order slips, recipes (ingredients per dish, so stock
// goes down by itself), suppliers + purchase orders, alerts and a stock history.
import { useEffect, useMemo, useRef, useState } from "react";
import { isUltraDemo } from "@/lib/ultra-demo";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bell,
  Check,
  ClipboardList,
  Loader2,
  Mic,
  MicOff,
  Minus,
  Pencil,
  Plus,
  Printer,
  Send,
  Trash2,
  Truck,
  Package,
  History,
  BookOpen,
  Sparkles,
  X,
} from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { parseStockWithAi, type StockRow } from "@/lib/ai-assistant";
import * as api from "@/lib/api";
import {
  UNITS,
  addItems,
  addMovement,
  archiveItem,
  cancelPurchaseOrder,
  createPurchaseOrder,
  deleteSupplier,
  fmtQty,
  listAlerts,
  listItems,
  listMovements,
  listPurchaseOrders,
  listRecipes,
  listSuppliers,
  markAlertsRead,
  markPurchaseOrderSent,
  parseStockList,
  receivePurchaseOrder,
  recordCount,
  restockSuggestion,
  roundQty,
  saveItem,
  saveRecipe,
  saveSupplier,
  sendRestockToSupplier,
  waLink,
  onChange,
  orderTokens,
  subscribeStock,
  type Movement,
  type InventoryItem,
  type PurchaseOrder,
  type Supplier,
  type Unit,
} from "@/lib/ultra";

const keys = {
  items: (r?: string) => ["inv-items", r],
  suppliers: (r?: string) => ["inv-suppliers", r],
  pos: (r?: string) => ["inv-pos", r],
  recipes: (r?: string) => ["inv-recipes", r],
  moves: (r?: string) => ["inv-moves", r],
  alerts: (r?: string) => ["alerts", r],
};

/** Keep stock live: database changes from any device, plus orders on this device. */
function useLiveStock(restaurantId?: string) {
  const qc = useQueryClient();
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!restaurantId) return;
    const refresh = () => {
      qc.invalidateQueries({ queryKey: keys.items(restaurantId) });
      qc.invalidateQueries({ queryKey: keys.moves(restaurantId) });
      qc.invalidateQueries({ queryKey: keys.alerts(restaurantId) });
    };
    const offDb = isUltraDemo() ? () => {} : subscribeStock(restaurantId, refresh);
    const offLocal = onChange("stock", restaurantId, refresh);
    setLive(true);
    return () => {
      offDb();
      offLocal();
      setLive(false);
    };
  }, [restaurantId, qc]);
  return live;
}

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
/** Used today per item (orders minus cancellations) and when it runs out at today's pace. */
function todayUsage(moves: Movement[], items: InventoryItem[]) {
  const since = startOfToday();
  const used = new Map<string, { qty: number; first: number }>();
  for (const m of moves) {
    const t = new Date(m.created_at).getTime();
    if (t < since || (m.reason !== "used" && m.reason !== "returned")) continue;
    const u = used.get(m.item_id) ?? { qty: 0, first: t };
    u.qty += -m.change;
    u.first = Math.min(u.first, t);
    used.set(m.item_id, u);
  }
  const out = new Map<string, { used: number; runsOut: string | null }>();
  for (const it of items) {
    const u = used.get(it.id);
    if (!u || u.qty <= 0) continue;
    const hours = Math.max(1, (Date.now() - u.first) / 3_600_000);
    const perHour = u.qty / hours;
    let runsOut: string | null = null;
    if (it.current_stock > 0 && perHour > 0) {
      const at = new Date(Date.now() + (it.current_stock / perHour) * 3_600_000);
      const close = new Date();
      close.setHours(23, 0, 0, 0);
      if (at < close) runsOut = at.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
    }
    out.set(it.id, { used: u.qty, runsOut });
  }
  return out;
}

function useInv() {
  const { restaurantId, restaurant, role } = useOutlet();
  const items = useQuery({ queryKey: keys.items(restaurantId), queryFn: () => listItems(restaurantId!), enabled: !!restaurantId });
  const suppliers = useQuery({ queryKey: keys.suppliers(restaurantId), queryFn: () => listSuppliers(restaurantId!), enabled: !!restaurantId });
  return { restaurantId: restaurantId!, restaurant, role, items: items.data ?? [], itemsLoading: items.isLoading, suppliers: suppliers.data ?? [] };
}

function stockTone(it: InventoryItem) {
  if (it.current_stock <= 0) return { label: "Out", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" };
  if (it.alert_at > 0 && it.current_stock <= it.alert_at) return { label: "Low", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
  if (it.daily_par > 0 && it.current_stock < it.daily_par) return { label: "Below need", cls: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300" };
  return { label: "OK", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
}

// =========================================================== Dictate / paste a list
function useSpeech(onText: (t: string) => void, lang: string, onStop?: () => void) {
  const [listening, setListening] = useState(false);
  const rec = useRef<any>(null);
  const stopCb = useRef(onStop);
  stopCb.current = onStop;
  const SR = typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;
  const start = () => {
    if (!SR) return;
    const r = new SR();
    r.lang = lang;
    r.interimResults = false;
    r.continuous = true;
    r.onresult = (e: any) => {
      let t = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript + ", ";
      if (t) onText(t);
    };
    r.onend = () => {
      setListening(false);
      stopCb.current?.();
    };
    r.onerror = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  };
  const stop = () => {
    rec.current?.stop();
    setListening(false);
  };
  return { supported: !!SR, listening, start, stop };
}

const SPEECH_LANGS = [
  { v: "en-IN", label: "English" },
  { v: "hi-IN", label: "हिन्दी" },
  { v: "bn-IN", label: "বাংলা" },
];

function AddItemsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { restaurantId } = useInv();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [lang, setLang] = useState("en-IN");
  const [asStock, setAsStock] = useState(true);
  const [step, setStep] = useState<"say" | "check">("say");
  const [rows, setRows] = useState<StockRow[]>([]);
  const [source, setSource] = useState<"ai" | "basic">("ai");
  const [making, setMaking] = useState(false);
  const textRef = useRef(text);
  textRef.current = text;

  const makeList = async (t = textRef.current) => {
    if (!t.trim() || making) return;
    setMaking(true);
    const r = await parseStockWithAi(t);
    setMaking(false);
    if (!r.items.length) {
      toast({ title: "Couldn't find any items", description: "Say or type the item with its amount, like: 3 kg paneer, 2 litre milk.", variant: "destructive" });
      return;
    }
    setRows(r.items);
    setSource(r.source);
    setStep("check");
  };
  const speech = useSpeech((t) => setText((x) => (x ? x.trim().replace(/,?$/, ", ") : "") + t), lang, () => makeList());
  useEffect(() => {
    if (!open) {
      setText("");
      setRows([]);
      setStep("say");
      speech.stop();
    }
  }, [open]);
  const setRow = (i: number, p: Partial<StockRow>) => setRows((x) => x.map((r, k) => (k === i ? { ...r, ...p, unsure: false } : r)));
  const good = rows.filter((r) => r.name.trim() && r.qty > 0);
  const unsure = rows.filter((r) => r.unsure).length;
  const save = useMutation({
    mutationFn: () => addItems(restaurantId, good.map((r) => ({ name: r.name.trim(), unit: r.unit, daily_par: r.qty, opening: asStock ? r.qty : 0 }))),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: keys.items(restaurantId) });
      toast({ title: `${c.length} item${c.length === 1 ? "" : "s"} added` });
      onOpenChange(false);
    },
    onError: (e: any) => toast({ title: "Couldn't add items", description: e.message, variant: "destructive" }),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{step === "say" ? "Add stock items" : "Check the list"}</DialogTitle>
          <DialogDescription>
            {step === "say"
              ? "Say or type your daily needs in English, Hindi or Bengali, for example: 2 kilo mushroom, teen kilo paneer, 30 eggs. AI turns it into a list for you to check."
              : "Nothing is saved yet. Fix anything that's wrong, then add."}
          </DialogDescription>
        </DialogHeader>
        {step === "say" ? (
          <div className="space-y-3">
            <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="2 kilo mushroom, 3 kg paneer, 5 kilo onion, 2 litre milk, 30 eggs" data-testid="stock-text" />
            <div className="flex flex-wrap items-center gap-2">
              {speech.supported ? (
                <>
                  <Select value={lang} onValueChange={setLang} disabled={speech.listening}>
                    <SelectTrigger className="w-[110px]"><SelectValue /></SelectTrigger>
                    <SelectContent>{SPEECH_LANGS.map((l) => <SelectItem key={l.v} value={l.v}>{l.label}</SelectItem>)}</SelectContent>
                  </Select>
                  <Button type="button" variant={speech.listening ? "destructive" : "outline"} onClick={speech.listening ? speech.stop : speech.start} className="gap-2">
                    {speech.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {speech.listening ? "Stop" : "Dictate"}
                  </Button>
                </>
              ) : (
                <span className="text-xs text-muted-foreground">Voice dictation works in Chrome, Edge and on Android. You can type or paste the list here.</span>
              )}
              {speech.listening && <span className="text-sm text-red-600 animate-pulse">Listening… speak your list, then tap Stop</span>}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {source === "basic" && (
              <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">Read with the basic list reader (AI isn't connected yet). Please check each row.</p>
            )}
            {unsure > 0 && (
              <p className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                {unsure} row{unsure === 1 ? "" : "s"} marked in amber: the amount or unit wasn't clear. Please check {unsure === 1 ? "it" : "them"}.
              </p>
            )}
            <div className="rounded-lg border overflow-x-auto">
              <table className="w-full text-sm" data-testid="stock-check">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="p-2 font-medium">Item</th>
                    <th className="p-2 font-medium w-24">Daily need</th>
                    <th className="p-2 font-medium w-28">Unit</th>
                    <th className="w-9" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className={`border-t ${r.unsure ? "bg-amber-50 dark:bg-amber-950/30" : ""}`}>
                      <td className="p-1.5"><Input value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} /></td>
                      <td className="p-1.5"><Input type="number" min={0} step="any" value={r.qty} onChange={(e) => setRow(i, { qty: +e.target.value })} /></td>
                      <td className="p-1.5">
                        <Select value={r.unit} onValueChange={(unit) => setRow(i, { unit: unit as Unit })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{UNITS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                        </Select>
                      </td>
                      <td className="p-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => setRows((x) => x.filter((_, k) => k !== i))} aria-label="Remove row">
                          <X className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button variant="outline" size="sm" onClick={() => setRows((x) => [...x, { name: "", qty: 1, unit: "kg" }])} className="gap-1"><Plus className="h-3.5 w-3.5" /> Add a row</Button>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={asStock} onCheckedChange={setAsStock} /> Also set today's stock to these amounts
            </label>
            <p className="text-xs text-muted-foreground">Low-stock alerts start at 30% of the daily need. You can change that per item.</p>
          </div>
        )}
        <DialogFooter className="gap-2">
          {step === "say" ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button disabled={!text.trim() || making || speech.listening} onClick={() => makeList()} className="gap-1.5">
                {making ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} {making ? "Making the list…" : "Make the list"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep("say")}>Back</Button>
              <Button disabled={!good.length || save.isPending} onClick={() => save.mutate()} data-testid="stock-confirm">
                {save.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Looks right, add {good.length} item{good.length === 1 ? "" : "s"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =========================================================== Edit one item
function ItemDialog({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  const { restaurantId, suppliers } = useInv();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [f, setF] = useState<any>(item);
  useEffect(() => {
    setF(item);
  }, [item]);
  const save = useMutation({
    mutationFn: () => saveItem(restaurantId, f),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.items(restaurantId) });
      onClose();
    },
    onError: (e: any) => toast({ title: "Couldn't save", description: e.message, variant: "destructive" }),
  });
  const remove = useMutation({
    mutationFn: () => archiveItem(item!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.items(restaurantId) });
      onClose();
    },
  });
  if (!f) return null;
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{f.id ? "Edit item" : "New item"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1"><Label>Name</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="space-y-1">
            <Label>Unit</Label>
            <Select value={f.unit} onValueChange={(unit) => setF({ ...f, unit })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{UNITS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1"><Label>Daily need</Label><Input type="number" min={0} step="any" value={f.daily_par} onChange={(e) => setF({ ...f, daily_par: e.target.value })} /></div>
          <div className="space-y-1"><Label>Alert when at or below</Label><Input type="number" min={0} step="any" value={f.alert_at} onChange={(e) => setF({ ...f, alert_at: e.target.value })} /></div>
          <div className="space-y-1"><Label>Cost per {f.unit} (₹, optional)</Label><Input type="number" min={0} step="any" value={f.cost_per_unit ?? ""} onChange={(e) => setF({ ...f, cost_per_unit: e.target.value })} /></div>
          <div className="col-span-2 space-y-1">
            <Label>Supplier</Label>
            <Select value={f.supplier_id ?? "none"} onValueChange={(v) => setF({ ...f, supplier_id: v === "none" ? null : v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No supplier</SelectItem>
                {suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {f.id ? (
            <Button variant="ghost" className="text-destructive" onClick={() => remove.mutate()}><Trash2 className="h-4 w-4 mr-1" /> Remove item</Button>
          ) : <span />}
          <Button disabled={!f.name?.trim() || save.isPending} onClick={() => save.mutate()}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =========================================================== Quick stock change
function AdjustDialog({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  const { restaurantId, role } = useInv();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState<"received" | "wastage" | "adjust">("received");
  useEffect(() => {
    setQty("");
    setReason(role === "kitchen" ? "wastage" : "received");
  }, [item, role]);
  const save = useMutation({
    mutationFn: () => {
      const q = Math.abs(+qty);
      return addMovement(restaurantId, item!.id, reason === "received" ? q : reason === "wastage" ? -q : +qty, reason);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.items(restaurantId) });
      qc.invalidateQueries({ queryKey: keys.moves(restaurantId) });
      onClose();
    },
    onError: (e: any) => toast({ title: "Couldn't save", description: e.message, variant: "destructive" }),
  });
  if (!item) return null;
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{item.name}</DialogTitle>
          <DialogDescription>In stock now: {fmtQty(item.current_stock)} {item.unit}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5">
            {(role === "kitchen" ? (["wastage"] as const) : (["received", "wastage", "adjust"] as const)).map((r) => (
              <Button key={r} type="button" variant={reason === r ? "default" : "outline"} size="sm" onClick={() => setReason(r)}>
                {r === "received" ? "Received" : r === "wastage" ? "Wasted" : "Correct ±"}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Input type="number" step="any" autoFocus value={qty} onChange={(e) => setQty(e.target.value)} placeholder={reason === "adjust" ? "e.g. -0.5 or 1" : "Quantity"} />
            <span className="text-sm text-muted-foreground w-12">{item.unit}</span>
          </div>
        </div>
        <DialogFooter>
          <Button disabled={!qty || +qty === 0 || save.isPending} onClick={() => save.mutate()}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =========================================================== End-of-day count
function CountDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { restaurantId, items } = useInv();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [counted, setCounted] = useState<Record<string, string>>({});
  useEffect(() => { if (open) setCounted({}); }, [open]);
  const save = useMutation({
    mutationFn: () =>
      recordCount(restaurantId, items, Object.fromEntries(Object.entries(counted).filter(([, v]) => v !== "").map(([k, v]) => [k, +v]))),
    onSuccess: (n) => {
      qc.invalidateQueries({ queryKey: keys.items(restaurantId) });
      qc.invalidateQueries({ queryKey: keys.moves(restaurantId) });
      toast({ title: n ? `Stock corrected for ${n} item${n === 1 ? "" : "s"}` : "Everything matched" });
      onOpenChange(false);
    },
    onError: (e: any) => toast({ title: "Couldn't save the count", description: e.message, variant: "destructive" }),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>End-of-day stock count</DialogTitle>
          <DialogDescription>Enter what is really left. The app corrects its estimate and shows the difference (often wastage). Leave blank to skip an item.</DialogDescription>
        </DialogHeader>
        <div className="rounded-lg border divide-y">
          {items.map((it) => {
            const v = counted[it.id];
            const diff = v !== undefined && v !== "" ? +v - it.current_stock : null;
            return (
              <div key={it.id} className="flex items-center gap-3 p-2.5">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{it.name}</p>
                  <p className="text-xs text-muted-foreground">App estimate: {fmtQty(it.current_stock)} {it.unit}</p>
                </div>
                <Input className="w-24" type="number" min={0} step="any" value={v ?? ""} onChange={(e) => setCounted((c) => ({ ...c, [it.id]: e.target.value }))} />
                <span className="w-10 text-sm text-muted-foreground">{it.unit}</span>
                <span className={`w-16 text-right text-xs tabular-nums ${diff === null ? "" : diff < 0 ? "text-red-600" : "text-emerald-600"}`}>
                  {diff === null ? "" : `${diff > 0 ? "+" : ""}${fmtQty(diff)}`}
                </span>
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <Button disabled={save.isPending} onClick={() => save.mutate()}>Save count</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =========================================================== Order slip / purchase order
function OrderSlipDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { restaurantId, restaurant, items, suppliers } = useInv();
  const qc = useQueryClient();
  const { toast } = useToast();
  const suggestion = useMemo(() => restockSuggestion(items), [items]);
  const [qty, setQty] = useState<Record<string, string>>({});
  useEffect(() => {
    if (open) setQty(Object.fromEntries(suggestion.map((s) => [s.item.id, String(s.qty)])));
  }, [open]);
  const lines = items.filter((it) => +(qty[it.id] || 0) > 0).map((it) => ({ item: it, qty: +qty[it.id] }));
  const groups = useMemo(() => {
    const m = new Map<string, { supplier: Supplier | null; lines: typeof lines }>();
    for (const l of lines) {
      const s = suppliers.find((x) => x.id === l.item.supplier_id) ?? null;
      const k = s?.id ?? "none";
      if (!m.has(k)) m.set(k, { supplier: s, lines: [] });
      m.get(k)!.lines.push(l);
    }
    return Array.from(m.values());
  }, [lines, suppliers]);
  const slipText = (g: (typeof groups)[number]) =>
    `${restaurant?.name} — order for ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" })}\n` +
    g.lines.map((l) => `• ${l.item.name}: ${fmtQty(l.qty)} ${l.item.unit}`).join("\n") +
    `\nPlease deliver today. Reply OK to confirm.`;
  const create = useMutation({
    mutationFn: async () => {
      const ids: string[] = [];
      for (const g of groups) ids.push(await createPurchaseOrder(restaurantId, g.supplier?.id ?? null, g.lines.map((l) => ({ item_id: l.item.id, qty: l.qty }))));
      return ids;
    },
    onSuccess: (ids) => {
      qc.invalidateQueries({ queryKey: keys.pos(restaurantId) });
      toast({ title: `${ids.length} purchase order${ids.length === 1 ? "" : "s"} created`, description: "Find them under Suppliers & orders to send and mark received." });
      onOpenChange(false);
    },
    onError: (e: any) => toast({ title: "Couldn't create the order", description: e.message, variant: "destructive" }),
  });
  const print = () => {
    const w = window.open("", "_blank", "width=420,height=640");
    if (!w) return;
    const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
    w.document.write(
      `<html><head><title>Order slip</title><style>body{font:14px system-ui;padding:16px}h1{font-size:18px}h2{font-size:15px;margin:16px 0 6px}td{padding:4px 8px;border-bottom:1px solid #ddd}</style></head><body><h1>${esc(restaurant?.name || "")} · order slip</h1><p>${new Date().toLocaleString("en-IN")}</p>` +
        groups.map((g) => `<h2>${esc(g.supplier?.name ?? "No supplier")}</h2><table>${g.lines.map((l) => `<tr><td>${esc(l.item.name)}</td><td>${fmtQty(l.qty)} ${l.item.unit}</td></tr>`).join("")}</table>`).join("") +
        `<script>window.print()</script></body></html>`,
    );
    w.document.close();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Order slip</DialogTitle>
          <DialogDescription>Amounts = daily need minus what is in stock. Change any amount before you send it.</DialogDescription>
        </DialogHeader>
        <div className="rounded-lg border divide-y">
          {items.map((it) => (
            <div key={it.id} className="flex items-center gap-3 p-2.5">
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{it.name}</p>
                <p className="text-xs text-muted-foreground">Have {fmtQty(it.current_stock)} · need {fmtQty(it.daily_par)} {it.unit}</p>
              </div>
              <Input className="w-24" type="number" min={0} step="any" value={qty[it.id] ?? ""} placeholder="0" onChange={(e) => setQty((q) => ({ ...q, [it.id]: e.target.value }))} />
              <span className="w-10 text-sm text-muted-foreground">{it.unit}</span>
            </div>
          ))}
        </div>
        {groups.length > 0 && (
          <div className="space-y-2">
            {groups.map((g, i) => (
              <div key={i} className="rounded-lg bg-muted/40 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{g.supplier?.name ?? "No supplier set"}</p>
                  {g.supplier?.whatsapp && (
                    <a className="text-emerald-700 dark:text-emerald-400 text-xs font-medium underline" href={waLink(g.supplier.whatsapp, slipText(g))} target="_blank" rel="noreferrer">
                      Send on WhatsApp
                    </a>
                  )}
                </div>
                <pre className="mt-1 whitespace-pre-wrap font-sans text-xs text-muted-foreground">{slipText(g)}</pre>
              </div>
            ))}
          </div>
        )}
        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={!lines.length} onClick={print}><Printer className="h-4 w-4 mr-1.5" /> Print / PDF</Button>
          <Button disabled={!lines.length || create.isPending} onClick={() => create.mutate()}><ClipboardList className="h-4 w-4 mr-1.5" /> Save as purchase order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =========================================================== Tabs
function StockTab() {
  const { items, itemsLoading, role, restaurantId } = useInv();
  const { data: moves = [] } = useQuery({ queryKey: keys.moves(restaurantId), queryFn: () => listMovements(restaurantId, 300), enabled: !!restaurantId });
  const usage = useMemo(() => todayUsage(moves, items), [moves, items]);
  const canManage = role === "owner" || role === "manager";
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [adjusting, setAdjusting] = useState<InventoryItem | null>(null);
  const [counting, setCounting] = useState(false);
  const [slip, setSlip] = useState(false);
  const low = items.filter((it) => it.alert_at > 0 && it.current_stock <= it.alert_at).length;
  const value = items.reduce((s, it) => s + (it.cost_per_unit ? Math.max(it.current_stock, 0) * it.cost_per_unit : 0), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Items</p><p className="text-2xl font-semibold">{items.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Low or out</p><p className={`text-2xl font-semibold ${low ? "text-amber-600" : ""}`}>{low}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Stock value</p><p className="text-2xl font-semibold">{value ? `₹${Math.round(value).toLocaleString("en-IN")}` : "—"}</p></CardContent></Card>
      </div>
      <div className="flex flex-wrap gap-2">
        {canManage && <Button onClick={() => setAdding(true)} className="gap-1.5"><Mic className="h-4 w-4" /> Add items (type or dictate)</Button>}
        {canManage && <Button variant="outline" onClick={() => setEditing({ name: "", unit: "kg", daily_par: 0, alert_at: 0 } as any)} className="gap-1.5"><Plus className="h-4 w-4" /> One item</Button>}
        {canManage && <Button variant="outline" disabled={!items.length} onClick={() => setSlip(true)} className="gap-1.5"><ClipboardList className="h-4 w-4" /> Order slip</Button>}
        <Button variant="outline" disabled={!items.length} onClick={() => setCounting(true)} className="gap-1.5"><Check className="h-4 w-4" /> End-of-day count</Button>
      </div>
      {itemsLoading ? (
        <div className="py-12 grid place-items-center"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !items.length ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Package className="h-10 w-10 mx-auto text-muted-foreground" />
            <p className="mt-3 font-medium">No stock items yet</p>
            <p className="text-sm text-muted-foreground mt-1">Add what you need every day, like 2 kg mushroom or 3 kg paneer. Then add ingredients to your dishes under Recipes.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y">
            {items.map((it) => {
              const tone = stockTone(it);
              const pct = it.daily_par > 0 ? Math.min(100, Math.max(0, (it.current_stock / it.daily_par) * 100)) : 100;
              return (
                <div key={it.id} className="flex items-center gap-3 p-3 sm:p-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">{it.name}</p>
                      <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${tone.cls}`}>{tone.label}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-muted overflow-hidden max-w-xs">
                      <div className={`h-full ${pct <= 30 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Daily need {fmtQty(it.daily_par)} {it.unit}{it.alert_at ? ` · alert at ${fmtQty(it.alert_at)}` : ""}
                      {usage.get(it.id) && <span className="text-foreground"> · used today {fmtQty(usage.get(it.id)!.used)} {it.unit}</span>}
                    </p>
                    {usage.get(it.id)?.runsOut && (
                      <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mt-0.5">At today's pace this runs out around {usage.get(it.id)!.runsOut}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums">{fmtQty(it.current_stock)}</p>
                    <p className="text-xs text-muted-foreground">{it.unit}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setAdjusting(it)} aria-label={`Change stock of ${it.name}`}>±</Button>
                  {canManage && <Button size="icon" variant="ghost" onClick={() => setEditing(it)} aria-label={`Edit ${it.name}`}><Pencil className="h-4 w-4" /></Button>}
                </div>
              );
            })}
          </div>
        </Card>
      )}
      <AddItemsDialog open={adding} onOpenChange={setAdding} />
      <ItemDialog item={editing} onClose={() => setEditing(null)} />
      <AdjustDialog item={adjusting} onClose={() => setAdjusting(null)} />
      <CountDialog open={counting} onOpenChange={setCounting} />
      <OrderSlipDialog open={slip} onOpenChange={setSlip} />
    </div>
  );
}

function RecipesTab() {
  const { restaurantId, items, role } = useInv();
  const canManage = role === "owner" || role === "manager";
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: products = [] } = useQuery({ queryKey: ["products", restaurantId], queryFn: () => api.getProducts(restaurantId), enabled: !!restaurantId });
  const { data: recipes = [] } = useQuery({ queryKey: keys.recipes(restaurantId), queryFn: () => listRecipes(restaurantId), enabled: !!restaurantId });
  const [open, setOpen] = useState<any | null>(null);
  const [lines, setLines] = useState<{ item_id: string; qty: string }[]>([]);
  const [search, setSearch] = useState("");
  const byProduct = useMemo(() => {
    const m = new Map<string, typeof recipes>();
    for (const r of recipes) m.set(r.product_id, [...(m.get(r.product_id) ?? []), r]);
    return m;
  }, [recipes]);
  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const save = useMutation({
    mutationFn: () => saveRecipe(restaurantId, open.id, lines.map((l) => ({ item_id: l.item_id, qty: +l.qty }))),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.recipes(restaurantId) });
      setOpen(null);
    },
    onError: (e: any) => toast({ title: "Couldn't save the recipe", description: e.message, variant: "destructive" }),
  });
  const shown = products.filter((p: any) => !p.deleted_at && p.name.toLowerCase().includes(search.toLowerCase()));
  const done = products.filter((p: any) => byProduct.has(p.id)).length;
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 text-sm text-muted-foreground">
          Add the ingredients in one serving of each dish (for example <b>Pasta: pasta 0.3 kg, cheese 0.04 kg</b>). When an order is accepted, these amounts are taken out of stock automatically, and put back if it is cancelled. Amounts are estimates; the end-of-day count corrects them.
        </CardContent>
      </Card>
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
        <Input className="sm:max-w-xs" placeholder="Search dishes" value={search} onChange={(e) => setSearch(e.target.value)} />
        <p className="text-sm text-muted-foreground">{done} of {products.length} dishes have a recipe</p>
      </div>
      {!items.length && <p className="text-sm text-amber-700">Add stock items first, then come back here.</p>}
      <Card className="overflow-hidden">
        <div className="divide-y">
          {shown.map((p: any) => {
            const r = byProduct.get(p.id) ?? [];
            return (
              <div key={p.id} className="flex items-center gap-3 p-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{p.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {r.length ? r.map((l) => `${itemById.get(l.item_id)?.name ?? "?"} ${fmtQty(l.qty)} ${itemById.get(l.item_id)?.unit ?? ""}`).join(" · ") : "No ingredients yet"}
                  </p>
                  {(() => {
                    const priced = r.filter((l) => itemById.get(l.item_id)?.cost_per_unit);
                    if (!r.length || priced.length !== r.length) return null;
                    const cost = r.reduce((sum, l) => sum + l.qty * (itemById.get(l.item_id)!.cost_per_unit as number), 0);
                    const pct = p.price ? Math.round((cost / Number(p.price)) * 100) : 0;
                    return <p className={`text-xs mt-0.5 ${pct > 40 ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}`}>Ingredient cost ₹{cost.toFixed(0)} per plate · {pct}% of the ₹{Number(p.price).toFixed(0)} price</p>;
                  })()}
                </div>
                {canManage && (
                  <Button size="sm" variant={r.length ? "outline" : "default"} disabled={!items.length} onClick={() => { setOpen(p); setLines(r.length ? r.map((l) => ({ item_id: l.item_id, qty: String(l.qty) })) : [{ item_id: "", qty: "" }]); }}>
                    {r.length ? "Edit" : "Add"}
                  </Button>
                )}
              </div>
            );
          })}
          {!shown.length && <p className="p-6 text-center text-sm text-muted-foreground">No dishes found</p>}
        </div>
      </Card>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{open?.name}</DialogTitle>
            <DialogDescription>Ingredients in one serving</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="flex items-center gap-2">
                <Select value={l.item_id} onValueChange={(item_id) => setLines((x) => x.map((y, j) => (j === i ? { ...y, item_id } : y)))}>
                  <SelectTrigger className="flex-1"><SelectValue placeholder="Ingredient" /></SelectTrigger>
                  <SelectContent>{items.map((it) => <SelectItem key={it.id} value={it.id}>{it.name}</SelectItem>)}</SelectContent>
                </Select>
                <Input className="w-24" type="number" min={0} step="any" placeholder="0.3" value={l.qty} onChange={(e) => setLines((x) => x.map((y, j) => (j === i ? { ...y, qty: e.target.value } : y)))} />
                <span className="w-10 text-sm text-muted-foreground">{itemById.get(l.item_id)?.unit ?? ""}</span>
                <Button size="icon" variant="ghost" aria-label="Remove" onClick={() => setLines((x) => x.filter((_, j) => j !== i))}><Minus className="h-4 w-4" /></Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setLines((x) => [...x, { item_id: "", qty: "" }])}><Plus className="h-4 w-4 mr-1" /> Ingredient</Button>
            <p className="text-xs text-muted-foreground">Tip: use the same unit as the stock item. 300 g of a kg item is 0.3.</p>
          </div>
          <DialogFooter>
            <Button disabled={save.isPending} onClick={() => save.mutate()}>Save recipe</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SuppliersTab() {
  const { restaurantId, restaurant, items, suppliers, role } = useInv();
  const canManage = role === "owner" || role === "manager";
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: pos = [], isLoading } = useQuery({ queryKey: keys.pos(restaurantId), queryFn: () => listPurchaseOrders(restaurantId), enabled: !!restaurantId });
  const [sup, setSup] = useState<Partial<Supplier> | null>(null);
  const [receiving, setReceiving] = useState<PurchaseOrder | null>(null);
  const [recv, setRecv] = useState<Record<string, string>>({});
  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const supById = useMemo(() => new Map(suppliers.map((s) => [s.id, s])), [suppliers]);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: keys.pos(restaurantId) });
    qc.invalidateQueries({ queryKey: keys.items(restaurantId) });
    qc.invalidateQueries({ queryKey: keys.suppliers(restaurantId) });
  };
  const saveSup = useMutation({
    mutationFn: () => saveSupplier(restaurantId, sup as any),
    onSuccess: () => { refresh(); setSup(null); },
    onError: (e: any) => toast({ title: "Couldn't save the supplier", description: e.message, variant: "destructive" }),
  });
  const poText = (po: PurchaseOrder) =>
    `Hi ${supById.get(po.supplier_id ?? "")?.name ?? ""}, ${restaurant?.name} needs:\n` +
    po.purchase_order_lines.map((l) => `• ${itemById.get(l.item_id)?.name}: ${fmtQty(l.qty_ordered)} ${itemById.get(l.item_id)?.unit}`).join("\n") +
    `\nPlease deliver today. Reply OK to confirm.`;
  const sendAuto = useMutation({
    mutationFn: (po: PurchaseOrder) => sendRestockToSupplier(restaurantId, po.id),
    onSuccess: (r) => { refresh(); toast({ title: r.status === "sent" ? "Sent to the supplier on WhatsApp" : "Logged as a test send", description: r.status === "sent" ? undefined : "Automatic WhatsApp needs an approved template. Use Tap to send for now." }); },
    onError: (e: any) => toast({ title: "Couldn't send", description: e.message, variant: "destructive" }),
  });
  const receive = useMutation({
    mutationFn: () => receivePurchaseOrder(receiving!.id, receiving!.purchase_order_lines.map((l) => ({ line_id: l.id, qty: recv[l.id] === undefined || recv[l.id] === "" ? l.qty_ordered : +recv[l.id] }))),
    onSuccess: () => { refresh(); setReceiving(null); toast({ title: "Stock topped up" }); },
    onError: (e: any) => toast({ title: "Couldn't receive", description: e.message, variant: "destructive" }),
  });
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">Suppliers</h3>
          {canManage && <Button size="sm" onClick={() => setSup({ name: "", whatsapp: "", auto_send: false })}><Plus className="h-4 w-4 mr-1" /> Supplier</Button>}
        </div>
        <Card className="overflow-hidden">
          <div className="divide-y">
            {suppliers.map((s) => (
              <div key={s.id} className="flex items-center gap-3 p-3">
                <Truck className="h-4 w-4 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.whatsapp ? `WhatsApp ${s.whatsapp}` : "No WhatsApp number"} · {items.filter((i) => i.supplier_id === s.id).map((i) => i.name).join(", ") || "no items linked"}
                  </p>
                </div>
                {s.auto_send && <Badge variant="secondary">Auto-send</Badge>}
                {canManage && <Button size="icon" variant="ghost" onClick={() => setSup(s)} aria-label={`Edit ${s.name}`}><Pencil className="h-4 w-4" /></Button>}
              </div>
            ))}
            {!suppliers.length && <p className="p-5 text-sm text-muted-foreground text-center">No suppliers yet. Add one, then link it to items (edit an item).</p>}
          </div>
        </Card>
      </div>
      <div>
        <h3 className="font-semibold mb-2">Purchase orders</h3>
        {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
          <div className="space-y-3">
            {pos.map((po) => {
              const s = supById.get(po.supplier_id ?? "");
              return (
                <Card key={po.id}>
                  <CardContent className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{s?.name ?? "No supplier"}</p>
                      <Badge variant={po.status === "received" ? "secondary" : po.status === "sent" ? "default" : "outline"}>{po.status}</Badge>
                      <span className="text-xs text-muted-foreground ml-auto">{new Date(po.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                    <ul className="mt-2 text-sm text-muted-foreground">
                      {po.purchase_order_lines.map((l) => (
                        <li key={l.id}>
                          {itemById.get(l.item_id)?.name ?? "Removed item"}: {fmtQty(l.qty_ordered)} {itemById.get(l.item_id)?.unit}
                          {l.qty_received !== null && <span className="text-emerald-700 dark:text-emerald-400"> · received {fmtQty(l.qty_received)}</span>}
                        </li>
                      ))}
                    </ul>
                    {canManage && po.status !== "received" && po.status !== "cancelled" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {s?.whatsapp && (
                          <Button size="sm" variant="outline" asChild>
                            <a href={waLink(s.whatsapp, poText(po))} target="_blank" rel="noreferrer" onClick={() => po.status === "draft" && markPurchaseOrderSent(po.id).then(refresh)}>
                              <Send className="h-3.5 w-3.5 mr-1.5" /> Tap to send on WhatsApp
                            </a>
                          </Button>
                        )}
                        {s?.whatsapp && s.auto_send && (
                          <Button size="sm" variant="outline" disabled={sendAuto.isPending} onClick={() => sendAuto.mutate(po)}>Send automatically</Button>
                        )}
                        {po.status === "draft" && <Button size="sm" variant="ghost" onClick={() => markPurchaseOrderSent(po.id).then(refresh)}>Mark sent</Button>}
                        <Button size="sm" onClick={() => { setReceiving(po); setRecv({}); }}><Check className="h-3.5 w-3.5 mr-1.5" /> Received</Button>
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => cancelPurchaseOrder(po.id).then(refresh)}>Cancel</Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
            {!pos.length && <p className="text-sm text-muted-foreground">No purchase orders yet. Make one from Stock → Order slip.</p>}
          </div>
        )}
      </div>

      <Dialog open={!!sup} onOpenChange={(o) => !o && setSup(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{sup?.id ? "Edit supplier" : "New supplier"}</DialogTitle></DialogHeader>
          {sup && (
            <div className="space-y-3">
              <div className="space-y-1"><Label>Name</Label><Input value={sup.name ?? ""} onChange={(e) => setSup({ ...sup, name: e.target.value })} placeholder="Raju Vegetables" /></div>
              <div className="space-y-1"><Label>WhatsApp number</Label><Input inputMode="tel" value={sup.whatsapp ?? ""} onChange={(e) => setSup({ ...sup, whatsapp: e.target.value })} placeholder="98765 43210" /></div>
              <label className="flex items-start gap-3 text-sm">
                <Switch checked={!!sup.auto_send} onCheckedChange={(auto_send) => setSup({ ...sup, auto_send })} />
                <span>Send restock orders automatically<br /><span className="text-xs text-muted-foreground">Off: you check and tap send. On: a Send automatically button appears (needs WhatsApp set up by Make a Brand).</span></span>
              </label>
              <div className="space-y-1"><Label>Notes</Label><Textarea rows={2} value={sup.notes ?? ""} onChange={(e) => setSup({ ...sup, notes: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:justify-between">
            {sup?.id ? <Button variant="ghost" className="text-destructive" onClick={() => deleteSupplier(sup.id!).then(() => { refresh(); setSup(null); })}>Delete</Button> : <span />}
            <Button disabled={!sup?.name?.trim() || saveSup.isPending} onClick={() => saveSup.mutate()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!receiving} onOpenChange={(o) => !o && setReceiving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark as received</DialogTitle>
            <DialogDescription>Change an amount if the delivery was short.</DialogDescription>
          </DialogHeader>
          <div className="divide-y rounded-lg border">
            {receiving?.purchase_order_lines.map((l) => (
              <div key={l.id} className="flex items-center gap-3 p-2.5">
                <span className="flex-1">{itemById.get(l.item_id)?.name}</span>
                <Input className="w-24" type="number" min={0} step="any" value={recv[l.id] ?? String(l.qty_ordered)} onChange={(e) => setRecv((r) => ({ ...r, [l.id]: e.target.value }))} />
                <span className="w-10 text-sm text-muted-foreground">{itemById.get(l.item_id)?.unit}</span>
              </div>
            ))}
          </div>
          <DialogFooter><Button disabled={receive.isPending} onClick={() => receive.mutate()}>Add to stock</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AlertsTab() {
  const { restaurantId } = useInv();
  const qc = useQueryClient();
  const { data: alerts = [], isLoading } = useQuery({ queryKey: keys.alerts(restaurantId), queryFn: () => listAlerts(restaurantId, 50), enabled: !!restaurantId });
  const unread = alerts.filter((a) => !a.read_at);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Low-stock alerts also pop up on screen, and go to your WhatsApp when it is set up.</p>
        {!!unread.length && <Button size="sm" variant="outline" onClick={() => markAlertsRead(restaurantId).then(() => qc.invalidateQueries({ queryKey: keys.alerts(restaurantId) }))}>Mark all read</Button>}
      </div>
      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
        <Card className="overflow-hidden">
          <div className="divide-y">
            {alerts.map((a) => (
              <div key={a.id} className={`flex gap-3 p-3 ${a.read_at ? "opacity-60" : ""}`}>
                <AlertTriangle className={`h-4 w-4 mt-0.5 ${a.kind === "out_of_stock" ? "text-red-600" : "text-amber-600"}`} />
                <div className="flex-1">
                  <p className="font-medium text-sm">{a.title}</p>
                  {a.body && <p className="text-xs text-muted-foreground">{a.body}</p>}
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(a.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              </div>
            ))}
            {!alerts.length && <p className="p-6 text-center text-sm text-muted-foreground">No alerts yet</p>}
          </div>
        </Card>
      )}
    </div>
  );
}

const REASON_LABEL: Record<string, string> = { opening: "Opening stock", received: "Received", used: "Used in orders", returned: "Order cancelled", wastage: "Wasted", count: "Stock count", adjust: "Correction" };
function HistoryTab() {
  const { restaurantId, items } = useInv();
  const { data: moves = [], isLoading } = useQuery({ queryKey: keys.moves(restaurantId), queryFn: () => listMovements(restaurantId, 300), enabled: !!restaurantId });
  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  // Per order: what each order took out of stock (and put back if cancelled)
  const perOrder = useMemo(() => {
    const m = new Map<string, { at: string; lines: Map<string, number>; cancelled: boolean }>();
    for (const mv of moves) {
      if (!mv.order_id || (mv.reason !== "used" && mv.reason !== "returned")) continue;
      const o = m.get(mv.order_id) ?? { at: mv.created_at, lines: new Map(), cancelled: false };
      o.lines.set(mv.item_id, (o.lines.get(mv.item_id) ?? 0) - mv.change);
      if (mv.reason === "returned") o.cancelled = true;
      if (mv.created_at > o.at) o.at = mv.created_at;
      m.set(mv.order_id, o);
    }
    return Array.from(m.entries()).sort((a, b) => b[1].at.localeCompare(a[1].at)).slice(0, 30);
  }, [moves]);
  const { data: tokens = {} } = useQuery({
    queryKey: ["order-tokens", perOrder.map(([id]) => id).join(",")],
    queryFn: () => orderTokens(perOrder.map(([id]) => id)),
    enabled: perOrder.length > 0,
  });
  // Usage per item over the last 7 days (from orders)
  const usage = useMemo(() => {
    const since = Date.now() - 7 * 86400_000;
    const m = new Map<string, number>();
    for (const mv of moves) if (mv.reason === "used" && new Date(mv.created_at).getTime() > since) m.set(mv.item_id, (m.get(mv.item_id) ?? 0) - mv.change);
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [moves]);
  return (
    <div className="space-y-4">
      {!!usage.length && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Used in orders, last 7 days</CardTitle><CardDescription>Estimated from recipes</CardDescription></CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
            {usage.map(([id, q]) => <div key={id} className="flex justify-between"><span>{itemById.get(id)?.name ?? "Removed item"}</span><span className="tabular-nums">{fmtQty(q)} {itemById.get(id)?.unit}</span></div>)}
          </CardContent>
        </Card>
      )}
      {!!perOrder.length && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Stock used per order</CardTitle><CardDescription>Taken out of stock as each order came in, from your recipes</CardDescription></CardHeader>
          <CardContent className="divide-y text-sm p-0">
            {perOrder.map(([id, o]) => (
              <div key={id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-6 py-2.5">
                <span className="font-medium w-36">{tokens[id] ?? "Order"}</span>
                <span className="text-xs text-muted-foreground w-24">{new Date(o.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</span>
                <span className="flex-1 min-w-[200px] text-muted-foreground">
                  {o.cancelled && Array.from(o.lines.values()).every((q) => Math.abs(q) < 1e-9)
                    ? "Cancelled · stock put back"
                    : Array.from(o.lines.entries()).filter(([, q]) => Math.abs(q) > 1e-9).map(([iid, q]) => `${itemById.get(iid)?.name ?? "Removed item"} ${fmtQty(q)} ${itemById.get(iid)?.unit ?? ""}`).join(" · ")}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
        <Card className="overflow-hidden">
          <div className="divide-y text-sm">
            {moves.map((m) => (
              <div key={m.id} className="flex items-center gap-3 p-2.5">
                <span className="w-28 text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                <span className="flex-1 truncate">{itemById.get(m.item_id)?.name ?? "Removed item"}</span>
                <span className="text-xs text-muted-foreground hidden sm:inline">{REASON_LABEL[m.reason]}</span>
                <span className={`w-20 text-right tabular-nums ${m.change < 0 ? "text-red-600" : "text-emerald-600"}`}>{m.change > 0 ? "+" : ""}{fmtQty(m.change)} {itemById.get(m.item_id)?.unit}</span>
              </div>
            ))}
            {!moves.length && <p className="p-6 text-center text-muted-foreground">No stock changes yet</p>}
          </div>
        </Card>
      )}
    </div>
  );
}

function LiveBadge() {
  const { restaurantId } = useOutlet();
  const live = useLiveStock(restaurantId);
  if (!live) return null;
  return (
    <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
      <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
      Live: stock updates as orders come in
    </p>
  );
}

export default function InventoryPage() {
  return (
    <DashboardLayout title="Inventory" description="Stock, recipes, suppliers and low-stock alerts">
      <UltraGate feature="Inventory" roles={["owner", "manager", "kitchen"]}>
        <LiveBadge />
        <Tabs defaultValue="stock">
          <TabsList className="w-full justify-start overflow-x-auto h-auto flex-nowrap">
            <TabsTrigger value="stock" className="gap-1.5"><Package className="h-4 w-4" /> Stock</TabsTrigger>
            <TabsTrigger value="recipes" className="gap-1.5"><BookOpen className="h-4 w-4" /> Recipes</TabsTrigger>
            <TabsTrigger value="suppliers" className="gap-1.5"><Truck className="h-4 w-4" /> Suppliers & orders</TabsTrigger>
            <TabsTrigger value="alerts" className="gap-1.5"><Bell className="h-4 w-4" /> Alerts</TabsTrigger>
            <TabsTrigger value="history" className="gap-1.5"><History className="h-4 w-4" /> History</TabsTrigger>
          </TabsList>
          <TabsContent value="stock" className="mt-4"><StockTab /></TabsContent>
          <TabsContent value="recipes" className="mt-4"><RecipesTab /></TabsContent>
          <TabsContent value="suppliers" className="mt-4"><SuppliersTab /></TabsContent>
          <TabsContent value="alerts" className="mt-4"><AlertsTab /></TabsContent>
          <TabsContent value="history" className="mt-4"><HistoryTab /></TabsContent>
        </Tabs>
      </UltraGate>
    </DashboardLayout>
  );
}
