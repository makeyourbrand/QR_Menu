// Quick setup for counter-only items: things staff bill at the counter that guests never see on the QR menu.
import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import * as api from "@/lib/api";

const PRESETS: { name: string; price: string }[] = [
  { name: "Cigarette (single)", price: "" },
  { name: "Cigarette pack", price: "" },
  { name: "Chewing gum", price: "" },
  { name: "Lighter", price: "" },
  { name: "Matchbox", price: "" },
  { name: "Chocolate", price: "" },
  { name: "Mints", price: "" },
  { name: "Water bottle", price: "" },
  { name: "Soft drink (can)", price: "" },
  { name: "Energy drink", price: "" },
];

export function CounterItemsDialog({
  restaurantId,
  categories,
  existingNames,
  open,
  onOpenChange,
  onDone,
}: {
  restaurantId: string;
  categories: { id: string; name: string }[];
  existingNames: string[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const [rows, setRows] = useState<{ name: string; price: string; on: boolean }[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const have = new Set(existingNames.map((n) => n.toLowerCase()));
    setRows(PRESETS.filter((p) => !have.has(p.name.toLowerCase())).map((p) => ({ ...p, on: false })));
  }, [open]);

  const picked = rows.filter((r) => r.on && r.name.trim());
  const missingPrice = picked.some((r) => !(parseFloat(r.price) > 0));

  const save = async () => {
    setBusy(true);
    try {
      let cat = categories.find((c) => c.name.trim().toLowerCase() === "counter items");
      if (!cat) cat = await api.createCategory(restaurantId, { name: "Counter items", order_index: 999 });
      for (const r of picked) {
        await api.createProduct(restaurantId, {
          category_id: cat.id,
          name: r.name.trim(),
          price: parseFloat(r.price),
          description: "",
          is_veg: true,
          image_url: null,
          counter_only: true,
        });
      }
      toast({ title: `${picked.length} counter item${picked.length === 1 ? "" : "s"} added`, description: "They're hidden from your QR menu. Add them to a bill from Orders → New Order." });
      onDone();
      onOpenChange(false);
    } catch (e: any) {
      toast({ title: "Couldn't add the items", description: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add counter items</DialogTitle>
          <DialogDescription>
            Things you sell at the counter that guests shouldn't see on the QR menu. Staff add them to the bill from Orders.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="flex items-center gap-2">
              <Checkbox checked={r.on} onCheckedChange={(v) => setRows((x) => x.map((y, j) => (j === i ? { ...y, on: v === true } : y)))} aria-label={`Add ${r.name}`} />
              <Input value={r.name} onChange={(e) => setRows((x) => x.map((y, j) => (j === i ? { ...y, name: e.target.value, on: true } : y)))} className="flex-1 min-w-0" />
              <div className="relative w-24 shrink-0">
                <span className="absolute left-2.5 top-2 text-sm text-muted-foreground">₹</span>
                <Input inputMode="decimal" value={r.price} placeholder="Price" className="pl-6" onChange={(e) => setRows((x) => x.map((y, j) => (j === i ? { ...y, price: e.target.value.replace(/[^\d.]/g, ""), on: true } : y)))} />
              </div>
              <Button size="icon" variant="ghost" aria-label="Remove row" onClick={() => setRows((x) => x.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setRows((x) => [...x, { name: "", price: "", on: true }])}><Plus className="h-4 w-4 mr-1" /> Another item</Button>
          <p className="text-xs text-amber-700 dark:text-amber-400 pt-1">Tobacco can't be sold to anyone under 18. Staff see a reminder when they bill it.</p>
        </div>
        <DialogFooter>
          <Button disabled={!picked.length || missingPrice || busy} onClick={save}>
            {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {missingPrice ? "Add a price to each ticked item" : `Add ${picked.length || ""} item${picked.length === 1 ? "" : "s"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
