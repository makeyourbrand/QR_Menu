// Veg/Non-Veg indicator component - Swiggy style
export function VegIndicator({ isVeg, size = "md" }: { isVeg: boolean; size?: "sm" | "md" }) {
  const outerSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  const innerSize = size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2";
  
  return (
    <div
      className={`${outerSize} border-2 flex items-center justify-center rounded-sm ${
        isVeg ? "border-green-600" : "border-red-600"
      }`}
    >
      <div
        className={`${innerSize} rounded-full ${
          isVeg ? "bg-green-600" : "bg-red-600"
        }`}
      />
    </div>
  );
}
