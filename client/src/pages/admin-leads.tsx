// Admin: people who asked for a call from the makeabrand.in pop-up (/dashboard/admin/leads).
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Loader2, Phone, PhoneCall } from "lucide-react";
import { DashboardLayout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";

type Lead = { id: string; name: string; business_name: string; phone: string; page: string | null; status: string; note: string | null; created_at: string; kind?: string | null; request?: string | null; email?: string | null; outlets?: number | null };
const STATUS: Record<string, string> = { new: "New", called: "Called", interested: "Interested", signed_up: "Signed up", not_interested: "Not interested" };
const db = supabase as any;

export default function AdminLeadsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [filter, setFilter] = useState("all");
  const { data: leads = [], isLoading, error } = useQuery({
    queryKey: ["sales-leads"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await db.from("sales_leads").select("*").order("created_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return data as Lead[];
    },
  });
  const update = async (id: string, patch: Partial<Lead>) => {
    const { error } = await db.from("sales_leads").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) toast({ title: "Couldn't save", description: error.message, variant: "destructive" });
    qc.invalidateQueries({ queryKey: ["sales-leads"] });
  };
  const shown = leads.filter((l) => filter === "all" || l.status === filter);
  const fresh = leads.filter((l) => l.status === "new").length;
  const download = () => {
    const rows = [["Date", "Type", "Name", "Business", "Phone", "Email", "Outlets", "Request", "Status", "Note", "Page"], ...leads.map((l) => [l.created_at.slice(0, 16).replace("T", " "), l.kind === "custom" ? "Custom plan" : "Call back", l.name, l.business_name, l.phone, l.email ?? "", l.outlets ?? "", l.request ?? "", STATUS[l.status] ?? l.status, l.note ?? "", l.page ?? ""])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = "sales-leads.csv";
    a.click();
  };
  return (
    <DashboardLayout title="Sales Leads" description="Visitors who asked our team to call them">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All ({leads.length})</SelectItem>
              {Object.entries(STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v} ({leads.filter((l) => l.status === k).length})</SelectItem>)}
            </SelectContent>
          </Select>
          {fresh > 0 && <span className="text-sm font-medium text-amber-700">{fresh} waiting for a call</span>}
          <Button variant="outline" className="ml-auto gap-1.5" onClick={download} disabled={!leads.length}><Download className="h-4 w-4" /> Download</Button>
        </div>
        {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : error ? (
          <p className="text-sm text-destructive">{(error as Error).message}</p>
        ) : !shown.length ? (
          <Card><CardContent className="p-8 text-center text-sm text-muted-foreground"><PhoneCall className="h-8 w-8 mx-auto mb-2" />No leads yet. They appear here when visitors fill in the pop-up or ask for a custom plan on makeabrand.in.</CardContent></Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="divide-y">
              {shown.map((l) => (
                <div key={l.id} className={`flex flex-wrap items-center gap-3 p-3 sm:p-4 ${l.status === "new" ? "bg-amber-50/60 dark:bg-amber-950/20" : ""}`}>
                  <div className="min-w-[180px] flex-1">
                    <p className="font-medium">
                      {l.business_name}
                      {l.kind === "custom" && <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800 align-middle">Custom plan</span>}
                    </p>
                    <p className="text-sm text-muted-foreground">{l.name} · {new Date(l.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
                  </div>
                  {l.kind === "custom" && l.request && (
                    <p className="order-last w-full whitespace-pre-wrap rounded-lg bg-muted/60 p-3 text-sm">
                      {l.outlets ? <b>{l.outlets} outlet{l.outlets > 1 ? "s" : ""} · </b> : null}
                      {l.email ? <span className="text-muted-foreground">{l.email} · </span> : null}
                      {l.request}
                    </p>
                  )}
                  <a href={`tel:+91${l.phone}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"><Phone className="h-4 w-4" />{l.phone}</a>
                  <a href={`https://wa.me/91${l.phone}`} target="_blank" rel="noreferrer" className="text-sm text-emerald-700 underline">WhatsApp</a>
                  <Select value={l.status} onValueChange={(status) => update(l.id, { status })}>
                    <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input className="w-full sm:w-56" placeholder="Note" defaultValue={l.note ?? ""} onBlur={(e) => e.target.value !== (l.note ?? "") && update(l.id, { note: e.target.value })} />
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
