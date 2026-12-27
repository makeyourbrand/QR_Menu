// Ultra Pro: staff accounts with roles (/dashboard/staff). Owner only.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2, Plus, Trash2, UserCog } from "lucide-react";
import { DashboardLayout } from "@/components/layout";
import { UltraGate, useOutlet } from "@/components/ultra/ultra-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { addStaff, listStaff, removeStaff, resetStaffPassword, updateStaff, type Staff, type StaffRole } from "@/lib/ultra";

const ROLES: { value: StaffRole; label: string; what: string }[] = [
  { value: "manager", label: "Manager", what: "Orders, menu, kitchen screen, inventory, guests, analytics, QR codes. No billing or staff." },
  { value: "kitchen", label: "Kitchen", what: "Kitchen screen and stock (log wastage and counts)." },
  { value: "cashier", label: "Cashier / waiter", what: "Orders panel, quick bills, mark paid, kitchen screen." },
];

function StaffList() {
  const { restaurantId, restaurant } = useOutlet();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: staff = [], isLoading } = useQuery({ queryKey: ["staff", restaurantId], queryFn: () => listStaff(restaurantId!), enabled: !!restaurantId });
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", role: "cashier" as StaffRole });
  const [reset, setReset] = useState<Staff | null>(null);
  const [pw, setPw] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["staff", restaurantId] });
  const add = useMutation({
    mutationFn: () => addStaff({ restaurantId: restaurantId!, ...f }),
    onSuccess: () => {
      refresh();
      setAdding(false);
      toast({ title: `${f.name} added`, description: `They sign in at makeabrand.in with ${f.email.trim().toLowerCase()}. Share the password with them yourself.` });
      setF({ name: "", email: "", phone: "", password: "", role: "cashier" });
    },
    onError: (e: any) => toast({ title: "Couldn't add staff", description: e.message, variant: "destructive" }),
  });
  const doReset = useMutation({
    mutationFn: () => resetStaffPassword(reset!.id, pw),
    onSuccess: () => { setReset(null); setPw(""); toast({ title: "Password changed" }); },
    onError: (e: any) => toast({ title: "Couldn't change the password", description: e.message, variant: "destructive" }),
  });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Staff of <b>{restaurant?.name}</b> sign in with their own email and password and only see this outlet.</p>
        <Button onClick={() => setAdding(true)} className="gap-1.5 shrink-0"><Plus className="h-4 w-4" /> Add staff</Button>
      </div>
      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : !staff.length ? (
        <Card><CardContent className="p-8 text-center">
          <UserCog className="h-10 w-10 mx-auto text-muted-foreground" />
          <p className="mt-3 font-medium">No staff yet</p>
          <p className="text-sm text-muted-foreground mt-1">Add your manager, kitchen and counter staff so they can use the app without your login.</p>
        </CardContent></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y">
            {staff.map((s) => (
              <div key={s.id} className={`flex flex-wrap items-center gap-3 p-3 sm:p-4 ${s.active ? "" : "opacity-60"}`}>
                <div className="flex-1 min-w-[160px]">
                  <p className="font-medium">{s.display_name}</p>
                  <p className="text-xs text-muted-foreground">{s.phone || "No phone"} · added {new Date(s.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                </div>
                <Select value={s.role} onValueChange={(role) => updateStaff(s.id, { role: role as StaffRole }).then(refresh)}>
                  <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                </Select>
                <label className="flex items-center gap-2 text-sm"><Switch checked={s.active} onCheckedChange={(active) => updateStaff(s.id, { active }).then(refresh)} /> {s.active ? "Active" : "Off"}</label>
                <Button size="icon" variant="ghost" aria-label="Change password" onClick={() => { setReset(s); setPw(""); }}><KeyRound className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" className="text-destructive" aria-label="Remove" onClick={() => removeStaff(s.id).then(refresh)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
        </Card>
      )}
      <Card><CardContent className="p-4 grid gap-2 sm:grid-cols-3 text-sm">
        {ROLES.map((r) => <div key={r.value}><p className="font-medium">{r.label}</p><p className="text-muted-foreground text-xs">{r.what}</p></div>)}
      </CardContent></Card>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add staff</DialogTitle>
            <DialogDescription>Turn them off any time; removing them takes away access straight away.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1"><Label>Name</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div className="space-y-1"><Label>Email (their login)</Label><Input type="email" autoComplete="off" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            <div className="space-y-1"><Label>Password for their first sign-in</Label><Input type="text" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="At least 6 characters" /><p className="text-xs text-muted-foreground">Not needed if they already have a Make a Brand account with this email.</p></div>
            <div className="space-y-1"><Label>Phone (optional)</Label><Input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
            <div className="space-y-1">
              <Label>Role</Label>
              <Select value={f.role} onValueChange={(role) => setF({ ...f, role: role as StaffRole })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{ROLES.find((r) => r.value === f.role)?.what}</p>
            </div>
          </div>
          <DialogFooter><Button disabled={!f.name.trim() || !f.email.trim() || add.isPending} onClick={() => add.mutate()}>{add.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Add</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!reset} onOpenChange={(o) => !o && setReset(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>New password for {reset?.display_name}</DialogTitle></DialogHeader>
          <Input type="text" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" />
          <DialogFooter><Button disabled={pw.length < 6 || doReset.isPending} onClick={() => doReset.mutate()}>Change password</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function StaffPage() {
  return (
    <DashboardLayout title="Staff" description="Logins for your team, each with a role">
      <UltraGate feature="Staff accounts" roles={["owner"]}>
        <StaffList />
      </UltraGate>
    </DashboardLayout>
  );
}
