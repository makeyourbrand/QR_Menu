// Admin: the shared dish photo library (/dashboard/admin/photos).
// New menus get these photos for dishes without one, until the owner uploads their own.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2, Pencil, Search, Trash2, Wand2 } from "lucide-react";
import { DashboardLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { uploadProductImage } from "@/lib/cloudinary";
import { deleteLibraryImage, listLibrary, matchLibrary, menuPhotoCandidates, saveLibraryImage, type LibraryImage } from "@/lib/ultra";

export default function AdminPhotosPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: lib = [], isLoading } = useQuery({ queryKey: ["image-library"], queryFn: () => listLibrary(true) });
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<(Partial<LibraryImage> & { aliasText?: string }) | null>(null);
  const [uploading, setUploading] = useState(false);
  const [tryName, setTryName] = useState("");
  const [candQ, setCandQ] = useState("");
  const cands = useQuery({ queryKey: ["photo-candidates", candQ], queryFn: () => menuPhotoCandidates(candQ), enabled: false });
  const refresh = () => qc.invalidateQueries({ queryKey: ["image-library"] });
  const save = useMutation({
    mutationFn: () => saveLibraryImage({ ...(edit as any), aliases: (edit?.aliasText ?? "").split(",").map((s) => s.trim()).filter(Boolean) }),
    onSuccess: () => { refresh(); setEdit(null); },
    onError: (e: any) => toast({ title: "Couldn't save", description: e.message, variant: "destructive" }),
  });
  const shown = lib.filter((i) => !q || [i.name, ...(i.aliases || [])].join(" ").toLowerCase().includes(q.toLowerCase()));
  const hit = tryName ? matchLibrary(tryName, lib) : null;
  const onFile = async (file?: File) => {
    if (!file || !edit) return;
    setUploading(true);
    try {
      const url = await uploadProductImage(file, "library");
      setEdit({ ...edit, image_url: url });
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };
  return (
    <DashboardLayout title="Photo Library" description="Sample dish photos for menus that don't have their own yet">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-2.5 top-2.5 text-muted-foreground" />
            <Input className="pl-8 w-64" placeholder="Search photos" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Button onClick={() => setEdit({ name: "", aliasText: "", image_url: "", is_veg: true, approved: true, source: "make-a-brand" })} className="gap-1.5"><ImagePlus className="h-4 w-4" /> Add photo</Button>
          <span className="text-sm text-muted-foreground ml-auto">{lib.length} photos</span>
        </div>

        <Card>
          <CardContent className="p-4 flex flex-wrap items-center gap-3">
            <Wand2 className="h-4 w-4 text-primary" />
            <span className="text-sm">Test a dish name:</span>
            <Input className="w-72" value={tryName} onChange={(e) => setTryName(e.target.value)} placeholder="Hyderabadi Chicken Dum Biryani (Full)" />
            {tryName && (hit ? <span className="flex items-center gap-2 text-sm"><img src={hit.image_url} alt="" className="h-9 w-9 rounded object-cover" /> → {hit.name}</span> : <span className="text-sm text-muted-foreground">No match</span>)}
          </CardContent>
        </Card>

        {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {shown.map((i) => (
              <Card key={i.id} className={`overflow-hidden ${i.approved ? "" : "opacity-60"}`}>
                <img src={i.image_url} alt={i.name} className="aspect-square w-full object-cover bg-muted" loading="lazy" />
                <CardContent className="p-2.5">
                  <div className="flex items-start gap-1">
                    <p className="font-medium text-sm leading-tight flex-1">{i.name}</p>
                    <span className={`mt-0.5 h-3 w-3 rounded-sm border-2 ${i.is_veg === false ? "border-red-600" : i.is_veg ? "border-green-600" : "border-zinc-400"}`} />
                  </div>
                  {!!i.aliases?.length && <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{i.aliases.join(", ")}</p>}
                  <div className="flex items-center gap-1 mt-1.5">
                    {!i.approved && <Badge variant="outline" className="text-[10px]">hidden</Badge>}
                    <Button size="icon" variant="ghost" className="h-7 w-7 ml-auto" aria-label="Edit" onClick={() => setEdit({ ...i, aliasText: (i.aliases || []).join(", ") })}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" aria-label="Delete" onClick={() => deleteLibraryImage(i.id).then(refresh)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Photos already on menus</CardTitle>
            <CardDescription>A restaurant's photos belong to that restaurant. Add one to the library only with their permission.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); cands.refetch(); }}>
              <Input className="w-64" placeholder="Dish name, e.g. biryani" value={candQ} onChange={(e) => setCandQ(e.target.value)} />
              <Button type="submit" variant="outline" disabled={cands.isFetching}>{cands.isFetching && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Find</Button>
            </form>
            {cands.error && <p className="text-sm text-destructive">{(cands.error as Error).message}</p>}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {(cands.data ?? []).map((c) => (
                <div key={c.image_url} className="rounded-lg border overflow-hidden">
                  <img src={c.image_url} alt={c.product_name} className="aspect-square w-full object-cover" loading="lazy" />
                  <div className="p-2">
                    <p className="text-xs font-medium truncate">{c.product_name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{c.restaurant_name}</p>
                    <Button size="sm" variant="outline" className="h-7 w-full mt-1.5 text-xs" onClick={() => setEdit({ name: c.product_name, aliasText: "", image_url: c.image_url, is_veg: null, approved: true, source: "restaurant", credit: c.restaurant_name })}>Add to library</Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edit?.id ? "Edit photo" : "Add photo"}</DialogTitle>
            <DialogDescription>Other names help matching, e.g. Chicken Biryani: chicken dum biryani, biryani chicken.</DialogDescription>
          </DialogHeader>
          {edit && (
            <div className="space-y-3">
              {edit.image_url ? <img src={edit.image_url} alt="" className="h-40 w-full object-cover rounded-lg" /> : null}
              <div className="flex gap-2 items-center">
                <Input value={edit.image_url ?? ""} onChange={(e) => setEdit({ ...edit, image_url: e.target.value })} placeholder="Photo URL" />
                <label className="shrink-0">
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
                  <span className="inline-flex h-9 items-center rounded-md border px-3 text-sm cursor-pointer hover:bg-muted">{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Upload"}</span>
                </label>
              </div>
              <div className="space-y-1"><Label>Dish name</Label><Input value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
              <div className="space-y-1"><Label>Other names (comma separated)</Label><Input value={edit.aliasText ?? ""} onChange={(e) => setEdit({ ...edit, aliasText: e.target.value })} /></div>
              <div className="flex items-center gap-4 text-sm">
                <label className="flex items-center gap-2"><Switch checked={edit.is_veg !== false} onCheckedChange={(on) => setEdit({ ...edit, is_veg: on })} /> Veg</label>
                <label className="flex items-center gap-2"><Switch checked={edit.approved !== false} onCheckedChange={(approved) => setEdit({ ...edit, approved })} /> In use</label>
              </div>
              {edit.source === "restaurant" && <p className="text-xs text-amber-700">From {edit.credit}'s menu. Only save if they agreed.</p>}
            </div>
          )}
          <DialogFooter><Button disabled={!edit?.name?.trim() || !edit?.image_url?.trim() || save.isPending} onClick={() => save.mutate()}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
