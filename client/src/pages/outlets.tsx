// Ultra Pro: more than one outlet under one owner + combined analytics (/dashboard/outlets).
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Loader2, Plus, Store, ArrowRight } from "lucide-react";
import { DashboardLayout } from "@/components/layout";
import { UltraGate, useOutlet } from "@/components/ultra/ultra-gate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { createOutlet, roleOf, setActiveOutletId } from "@/lib/ultra";

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function Combined({ outlets }: { outlets: any[] }) {
  const [period, setPeriod] = useState("7");
  const ids = outlets.map((o) => o.id);
  const { data = [], isLoading } = useQuery({
    queryKey: ["outlets-analytics", ids.join(","), period],
    enabled: ids.length > 0,
    queryFn: async () => {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - (+period - 1));
      const { data, error } = await (supabase as any)
        .from("orders")
        .select("restaurant_id, total_amount, status, created_at, order_items(product_name, quantity)")
        .in("restaurant_id", ids)
        .gte("created_at", start.toISOString())
        .neq("status", "cancelled")
        .limit(20000);
      if (error) throw error;
      return data as any[];
    },
  });
  const rows = useMemo(() => {
    const per = outlets.map((o) => {
      const os = data.filter((d) => d.restaurant_id === o.id);
      const sales = os.reduce((s, d) => s + Number(d.total_amount || 0), 0);
      const items = new Map<string, number>();
      for (const d of os) for (const i of d.order_items || []) items.set(i.product_name, (items.get(i.product_name) ?? 0) + i.quantity);
      const top = Array.from(items.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3);
      return { outlet: o, orders: os.length, sales, avg: os.length ? sales / os.length : 0, top };
    });
    return per;
  }, [data, outlets]);
  const total = rows.reduce((a, r) => ({ orders: a.orders + r.orders, sales: a.sales + r.sales }), { orders: 0, sales: 0 });
  const maxSales = Math.max(1, ...rows.map((r) => r.sales));
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">All outlets together</CardTitle>
        <ToggleGroup type="single" value={period} onValueChange={(v) => v && setPeriod(v)} size="sm">
          <ToggleGroupItem value="1">Today</ToggleGroupItem>
          <ToggleGroupItem value="7">7 days</ToggleGroupItem>
          <ToggleGroupItem value="30">30 days</ToggleGroupItem>
        </ToggleGroup>
      </CardHeader>
      <CardContent>
        {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
          <>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="rounded-lg bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Sales</p><p className="text-xl font-semibold">{rupees(total.sales)}</p></div>
              <div className="rounded-lg bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Orders</p><p className="text-xl font-semibold">{total.orders}</p></div>
              <div className="rounded-lg bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Average bill</p><p className="text-xl font-semibold">{total.orders ? rupees(total.sales / total.orders) : "—"}</p></div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[560px]">
                <thead className="text-left text-muted-foreground">
                  <tr><th className="py-2 font-medium">Outlet</th><th className="py-2 font-medium">Sales</th><th className="py-2 font-medium text-right">Orders</th><th className="py-2 font-medium text-right">Avg bill</th><th className="py-2 font-medium pl-4">Best sellers</th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.outlet.id} className="border-t align-top">
                      <td className="py-2.5 font-medium">{r.outlet.name}</td>
                      <td className="py-2.5 w-48">
                        <div className="flex items-center gap-2"><div className="h-2 rounded bg-primary/70" style={{ width: `${(r.sales / maxSales) * 100}%`, minWidth: r.sales ? 4 : 0 }} /><span className="tabular-nums text-xs">{rupees(r.sales)}</span></div>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{r.orders}</td>
                      <td className="py-2.5 text-right tabular-nums">{r.orders ? rupees(r.avg) : "—"}</td>
                      <td className="py-2.5 pl-4 text-xs text-muted-foreground">{r.top.map(([n, q]) => `${n} (${q})`).join(", ") || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function OutletsBody() {
  const { outlets, restaurant } = useOutlet();
  const owned = outlets.filter((o) => roleOf(o) === "owner");
  const qc = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [copyFrom, setCopyFrom] = useState<string>("none");
  const add = useMutation({
    mutationFn: () => createOutlet(name, copyFrom === "none" ? null : copyFrom),
    onSuccess: (id) => {
      setActiveOutletId(id);
      qc.invalidateQueries();
      setAdding(false);
      toast({ title: `${name} is ready`, description: "You're now working in the new outlet. Switch outlets from the menu on the left." });
      setName("");
      setLocation("/dashboard/menu");
    },
    onError: (e: any) => toast({ title: "Couldn't add the outlet", description: e.message, variant: "destructive" }),
  });
  const open = (id: string) => {
    setActiveOutletId(id);
    qc.invalidateQueries();
    setLocation("/dashboard");
  };
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Each outlet has its own menu, QR codes, orders, staff and stock. Your login stays the same.</p>
        <Button onClick={() => setAdding(true)} className="gap-1.5 shrink-0"><Plus className="h-4 w-4" /> Add outlet</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {owned.map((o) => (
          <Card key={o.id} className={o.id === restaurant?.id ? "ring-2 ring-primary/40" : ""}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary grid place-items-center"><Store className="h-5 w-5" /></div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{o.name}</p>
                  <p className="text-xs text-muted-foreground">{o.plan_type === "pro" ? "Ultra Pro" : o.plan_type ?? "No plan"}{o.plan_end_date ? ` · until ${new Date(o.plan_end_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""}</p>
                </div>
                {o.id === restaurant?.id && <Badge variant="secondary">Open</Badge>}
              </div>
              {o.id !== restaurant?.id && <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => open(o.id)}>Switch to this outlet <ArrowRight className="h-3.5 w-3.5 ml-1.5" /></Button>}
            </CardContent>
          </Card>
        ))}
      </div>
      {owned.length > 1 ? <Combined outlets={owned} /> : <p className="text-sm text-muted-foreground">Add a second outlet to see both side by side here.</p>}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add an outlet</DialogTitle>
            <DialogDescription>It shares your Ultra Pro plan dates. Billing for extra outlets is to be confirmed.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Outlet name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Hungry Helper" /></div>
            <div className="space-y-1">
              <Label>Start with a menu</Label>
              <Select value={copyFrom} onValueChange={setCopyFrom}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Empty menu</SelectItem>
                  {owned.map((o) => <SelectItem key={o.id} value={o.id}>Copy menu from {o.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter><Button disabled={!name.trim() || add.isPending} onClick={() => add.mutate()}>{add.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Add outlet</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function OutletsPage() {
  return (
    <DashboardLayout title="Outlets" description="Run several restaurants from one login">
      <UltraGate feature="More than one outlet" roles={["owner"]}>
        <OutletsBody />
      </UltraGate>
    </DashboardLayout>
  );
}
