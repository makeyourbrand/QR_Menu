import { useState, useRef } from "react";
import JSZip from "jszip";
import * as XLSX from "xlsx";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Upload,
  FileSpreadsheet,
  FileArchive,
  CheckCircle,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import * as api from "@/lib/api";
import { fillFromLibrary } from "@/lib/ultra";
import { supabase } from "@/lib/api";
import { uploadProductImage } from "@/lib/cloudinary";

interface ExcelImportDialogProps {
  restaurantId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
}

interface ParsedRow {
  name: string;
  price: number;
  description: string;
  category: string;
  isVeg: boolean;
  imageFileName?: string;
  imageFile?: File;
  imageFound: boolean;
  isValid: boolean;
  errorMsg?: string;
}

export function ExcelImportDialog({
  restaurantId,
  open,
  onOpenChange,
  onImportComplete,
}: ExcelImportDialogProps) {
  const { toast } = useToast();
  
  // File states
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [zipFile, setZipFile] = useState<File | null>(null);
  
  // Processing states
  const [step, setStep] = useState<"upload" | "preview" | "importing" | "success">("upload");
  const [parsedItems, setParsedItems] = useState<ParsedRow[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const [currentAction, setCurrentAction] = useState("");
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  
  const excelInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  const resetState = () => {
    setExcelFile(null);
    setZipFile(null);
    setParsedItems([]);
    setStep("upload");
    setImportProgress(0);
    setCurrentAction("");
    setIsProcessingFiles(false);
    if (excelInputRef.current) excelInputRef.current.value = "";
    if (zipInputRef.current) zipInputRef.current.value = "";
  };

  const handleClose = () => {
    if (step !== "importing") {
      onOpenChange(false);
      // Short delay before resetting to avoid jarring UI transitions during collapse
      setTimeout(resetState, 300);
    }
  };

  // Safe search helper for raw Excel row keys
  const findValue = (row: any, keys: string[]) => {
    for (const key of keys) {
      const foundKey = Object.keys(row).find(
        (k) => k.toLowerCase().trim() === key.toLowerCase().trim()
      );
      if (foundKey !== undefined) return row[foundKey];
    }
    return undefined;
  };

  const processFiles = async () => {
    if (!excelFile) {
      toast({
        title: "Missing file",
        description: "Please upload an Excel spreadsheet.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessingFiles(true);
    try {
      // 1. Load ZIP contents if uploaded
      const zipImages: Record<string, File> = {};
      if (zipFile) {
        const zip = await JSZip.loadAsync(zipFile);
        const imagePromises: Promise<void>[] = [];

        zip.forEach((relativePath, file) => {
          if (!file.dir) {
            const fileName = relativePath.split("/").pop() || "";
            // Skip system hidden files (like __MACOSX)
            if (fileName.startsWith(".")) return;

            const extIndex = fileName.lastIndexOf(".");
            if (extIndex !== -1) {
              const nameWithoutExt = fileName.substring(0, extIndex).toLowerCase().trim().replace(/[-_]/g, " ");
              const ext = fileName.substring(extIndex).toLowerCase();
              
              if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
                const uploadPromise = file.async("blob").then((blob) => {
                  zipImages[nameWithoutExt] = new File([blob], fileName, { type: blob.type || "image/jpeg" });
                });
                imagePromises.push(uploadPromise);
              }
            }
          }
        });
        await Promise.all(imagePromises);
      }

      // 2. Parse Excel
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: "array" });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const rawRows = XLSX.utils.sheet_to_json<any>(worksheet);

          if (rawRows.length === 0) {
            throw new Error("The uploaded Excel sheet contains no rows of data.");
          }

          const items: ParsedRow[] = [];

          for (const row of rawRows) {
            // Find columns flexibly
            const dishName = findValue(row, ["Dish Name", "Name", "Dish", "Item", "Item Name"]);
            const priceVal = findValue(row, ["Price", "Pricing", "Rate", "Cost", "Amount"]);
            const categoryVal = findValue(row, ["Category", "Section", "Group", "Menu Category"]);
            const descVal = findValue(row, ["Description", "Detail", "Details"]) || "";
            const vegVal = findValue(row, ["Is Veg", "Veg", "Vegetarian", "Type"]);

            const name = dishName ? String(dishName).trim() : "";
            const category = categoryVal ? String(categoryVal).trim() : "";
            const description = String(descVal).trim();
            const price = parseFloat(priceVal);

            let isVeg = true;
            if (vegVal !== undefined && vegVal !== null) {
              const valStr = String(vegVal).toLowerCase().trim();
              if (["non-veg", "nonveg", "nv", "no", "false", "n"].includes(valStr)) {
                isVeg = false;
              }
            }

            // Validation checks
            let isValid = true;
            let errorMsg = "";

            if (!name) {
              isValid = false;
              errorMsg = "Missing dish name";
            } else if (isNaN(price) || price <= 0) {
              isValid = false;
              errorMsg = "Invalid price (must be > 0)";
            } else if (!category) {
              isValid = false;
              errorMsg = "Missing category";
            }

            // Image matching
            let imageFound = false;
            let imageFile: File | undefined;
            let imageFileName = "";

            if (name) {
              const normalizedName = name.toLowerCase().trim().replace(/[-_]/g, " ");
              if (zipImages[normalizedName]) {
                imageFound = true;
                imageFile = zipImages[normalizedName];
                imageFileName = imageFile.name;
              }
            }

            items.push({
              name,
              price: isNaN(price) ? 0 : price,
              description,
              category,
              isVeg,
              imageFile,
              imageFileName,
              imageFound,
              isValid,
              errorMsg,
            });
          }

          setParsedItems(items);
          setStep("preview");
        } catch (err: any) {
          toast({
            title: "Parse Error",
            description: err.message || "Failed to parse the Excel file.",
            variant: "destructive",
          });
        } finally {
          setIsProcessingFiles(false);
        }
      };

      reader.readAsArrayBuffer(excelFile);
    } catch (err: any) {
      toast({
        title: "Processing Failed",
        description: err.message || "An error occurred while preparing your files.",
        variant: "destructive",
      });
      setIsProcessingFiles(false);
    }
  };

  const handleImport = async () => {
    const validItems = parsedItems.filter((i) => i.isValid);
    if (validItems.length === 0) {
      toast({
        title: "No valid items",
        description: "There are no valid items to import.",
        variant: "destructive",
      });
      return;
    }

    setStep("importing");
    setImportProgress(10);
    
    try {
      // 1. Process Categories
      setCurrentAction("Resolving menu categories...");
      const uniqueCategories = Array.from(new Set(validItems.map((i) => i.category)));
      
      // Fetch existing categories
      const existingCategories = await api.getCategories(restaurantId);
      const existingCatMap = new Map(existingCategories.map((c) => [c.name.toLowerCase().trim(), c.id]));
      
      // Identify missing categories
      const missingCategories = uniqueCategories.filter(
        (cat) => !existingCatMap.has(cat.toLowerCase().trim())
      );

      let maxIndex = existingCategories.reduce((max, c) => Math.max(max, c.order_index), 0);
      const categoryIdMap = new Map<string, string>();
      
      // Copy existing categories map to active mapping
      existingCatMap.forEach((id, name) => {
        categoryIdMap.set(name, id);
      });

      // Create missing categories sequentially
      for (let i = 0; i < missingCategories.length; i++) {
        const catName = missingCategories[i];
        maxIndex += 1;
        const newCat = await api.createCategory(restaurantId, {
          name: catName,
          order_index: maxIndex,
        });
        categoryIdMap.set(catName.toLowerCase().trim(), newCat.id);
      }

      setImportProgress(30);

      // 2. Upload Images and Prepare Products
      setCurrentAction("Compressing and uploading food images...");
      const preparedProducts: any[] = [];
      const totalItems = validItems.length;

      for (let i = 0; i < totalItems; i++) {
        const item = validItems[i];
        const progressOffset = 30 + Math.round((i / totalItems) * 50); // scales from 30% to 80%
        setImportProgress(progressOffset);
        setCurrentAction(`Uploading image for "${item.name}"... (${i + 1}/${totalItems})`);

        let imageUrl: string | null = null;
        if (item.imageFile) {
          try {
            imageUrl = await uploadProductImage(item.imageFile, restaurantId);
          } catch (imgErr) {
            console.error(`Failed to upload image for ${item.name}:`, imgErr);
            // Non-blocking: continue product creation even if image upload fails
          }
        }

        const categoryId = categoryIdMap.get(item.category.toLowerCase().trim());

        preparedProducts.push({
          restaurant_id: restaurantId,
          category_id: categoryId,
          name: item.name,
          price: item.price,
          description: item.description,
          is_veg: item.isVeg,
          image_url: imageUrl,
          is_available: true,
        });
      }

      // Dishes without a photo get a sample from the shared photo library.
      setCurrentAction("Finding sample photos for dishes without one...");
      const withPhotos = await fillFromLibrary(preparedProducts);
      preparedProducts.splice(0, preparedProducts.length, ...withPhotos);

      setImportProgress(85);
      setCurrentAction("Saving products to menu...");

      // 3. Batch insert products
      const { error: batchErr } = await supabase
        .from("products")
        .insert(preparedProducts);

      if (batchErr) throw batchErr;

      setImportProgress(100);
      setStep("success");
      onImportComplete();
      toast({
        title: "Import Complete",
        description: `Successfully imported ${preparedProducts.length} items to your menu!`,
      });
    } catch (err: any) {
      console.error("Batch menu import failed:", err);
      toast({
        title: "Import Failed",
        description: err.message || "An error occurred while importing your menu.",
        variant: "destructive",
      });
      setStep("preview"); // fallback to preview
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className={`${step === "preview" ? "max-w-4xl" : "max-w-md"} max-h-[85vh] flex flex-col p-6`}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Automated Excel Menu Import
          </DialogTitle>
          <DialogDescription>
            Import dozens of menu items instantly. Upload an Excel sheet containing your dishes, and optionally a ZIP file containing their matching images.
          </DialogDescription>
        </DialogHeader>

        {/* STEP 1: UPLOAD */}
        {step === "upload" && (
          <div className="space-y-5 my-4 flex-1">
            <Alert className="bg-primary/5 border-primary/20">
              <AlertCircle className="h-4 w-4 text-primary" />
              <AlertDescription className="text-xs text-muted-foreground">
                Your spreadsheet should contain columns for: **Dish Name, Price, Category**, and optionally **Description** and **Veg/Non-Veg**.
              </AlertDescription>
            </Alert>

            {/* Excel Upload Card */}
            <div
              onClick={() => excelInputRef.current?.click()}
              className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-secondary/20 transition-all flex flex-col items-center justify-center min-h-[120px]"
            >
              <input
                type="file"
                ref={excelInputRef}
                accept=".xlsx,.xls,.csv"
                onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <FileSpreadsheet className={`h-10 w-10 mb-2 ${excelFile ? "text-green-500 animate-pulse" : "text-muted-foreground"}`} />
              {excelFile ? (
                <div>
                  <p className="text-sm font-semibold text-foreground truncate max-w-[300px]">{excelFile.name}</p>
                  <p className="text-xs text-muted-foreground">{(excelFile.size / 1024).toFixed(1)} KB · Click to change</p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-medium">Select Excel / CSV menu sheet *</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Supports .xlsx, .xls, .csv</p>
                </div>
              )}
            </div>

            {/* ZIP Images Upload Card */}
            <div
              onClick={() => zipInputRef.current?.click()}
              className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-secondary/20 transition-all flex flex-col items-center justify-center min-h-[120px]"
            >
              <input
                type="file"
                ref={zipInputRef}
                accept=".zip"
                onChange={(e) => setZipFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <FileArchive className={`h-10 w-10 mb-2 ${zipFile ? "text-purple-500 animate-pulse" : "text-muted-foreground"}`} />
              {zipFile ? (
                <div>
                  <p className="text-sm font-semibold text-foreground truncate max-w-[300px]">{zipFile.name}</p>
                  <p className="text-xs text-muted-foreground">{(zipFile.size / 1024 / 1024).toFixed(1)} MB · Click to change</p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-medium">Select ZIP folder of dish images (Optional)</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Keep filenames matching the dish names (e.g. "margarita pizza.jpg")</p>
                </div>
              )}
            </div>

            <DialogFooter className="pt-2">
              <Button variant="outline" onClick={handleClose} disabled={isProcessingFiles}>Cancel</Button>
              <Button onClick={processFiles} disabled={!excelFile || isProcessingFiles}>
                {isProcessingFiles ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Validate & Preview
                  </>
                )}
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* STEP 2: PREVIEW */}
        {step === "preview" && (
          <div className="flex-1 overflow-hidden flex flex-col my-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground font-medium">
                Found {parsedItems.length} rows. {parsedItems.filter(i => i.isValid).length} are valid and ready to import.
              </p>
              {parsedItems.some(i => !i.isValid) && (
                <Badge variant="destructive" className="animate-bounce">
                  Warnings Found
                </Badge>
              )}
            </div>

            <div className="flex-1 border rounded-lg overflow-y-auto max-h-[45vh]">
              <Table>
                <TableHeader className="bg-muted/50 sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-[80px]">Status</TableHead>
                    <TableHead>Dish Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Image status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedItems.map((item, index) => (
                    <TableRow key={index} className={item.isValid ? "" : "bg-red-50/30 hover:bg-red-50/50"}>
                      <TableCell>
                        {item.isValid ? (
                          <Badge className="bg-green-500">Ready</Badge>
                        ) : (
                          <Badge variant="destructive">Skip</Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold text-sm">
                        {item.name || <span className="text-red-500 italic">Empty Name</span>}
                        {!item.isValid && item.errorMsg && (
                          <p className="text-[10px] text-red-500 font-normal">{item.errorMsg}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">{item.category}</TableCell>
                      <TableCell className="text-right font-medium text-xs">₹{item.price}</TableCell>
                      <TableCell className="text-xs truncate max-w-[150px]" title={item.description}>
                        {item.description || <span className="text-muted-foreground italic">None</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={item.isVeg ? "text-green-600 border-green-200 bg-green-50/30" : "text-red-600 border-red-200 bg-red-50/30"}>
                          {item.isVeg ? "Veg" : "Non-Veg"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {item.imageFound ? (
                          <span className="text-green-600 font-medium flex items-center gap-1">
                            <CheckCircle className="h-3.5 w-3.5" />
                            {item.imageFileName}
                          </span>
                        ) : zipFile ? (
                          <span className="text-muted-foreground italic flex items-center gap-1">
                            <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                            No match
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs italic">N/A</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <DialogFooter className="pt-2">
              <Button variant="outline" onClick={() => setStep("upload")}>Back</Button>
              <Button onClick={handleImport} className="bg-primary hover:bg-primary/90">
                Import Menu ({parsedItems.filter(i => i.isValid).length} items)
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* STEP 3: IMPORTING */}
        {step === "importing" && (
          <div className="space-y-6 my-8 py-4 flex flex-col items-center justify-center text-center">
            <Loader2 className="h-10 w-10 text-primary animate-spin" />
            <div className="space-y-2 w-full px-4">
              <h3 className="font-semibold text-lg">{currentAction}</h3>
              <Progress value={importProgress} className="h-2 w-full" />
              <p className="text-xs text-muted-foreground">{importProgress}% Completed</p>
            </div>
          </div>
        )}

        {/* STEP 4: SUCCESS */}
        {step === "success" && (
          <div className="space-y-5 my-6 flex flex-col items-center justify-center text-center">
            <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center text-green-600">
              <CheckCircle className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-xl text-foreground">Import Successful!</h3>
              <p className="text-sm text-muted-foreground">
                Your menu sheet has been processed, categories mapped, images uploaded, and items added to your database.
              </p>
            </div>
            <DialogFooter className="w-full pt-2">
              <Button onClick={handleClose} className="w-full">Done & View Menu</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
