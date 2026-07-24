// Veg/Non-Veg indicator component - Swiggy style
export function VegIndicator({ isVeg, size = "md", isBeverage = false }: { isVeg: boolean; size?: "sm" | "md"; isBeverage?: boolean }) {
  const outerSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  const innerSize = size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2";
  
  if (isBeverage) {
    return (
      <div
        className={`${outerSize} border-2 flex items-center justify-center rounded-sm ${
          isVeg ? "border-blue-500" : "border-orange-500"
        }`}
        title={isVeg ? "Cold Beverage" : "Hot Beverage"}
      >
        <div
          className={`${innerSize} rounded-full ${
            isVeg ? "bg-blue-500" : "bg-orange-500"
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`${outerSize} border-2 flex items-center justify-center rounded-sm ${
        isVeg ? "border-green-600" : "border-red-600"
      }`}
      title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
    >
      <div
        className={`${innerSize} rounded-full ${
          isVeg ? "bg-green-600" : "bg-red-600"
        }`}
      />
    </div>
  );
}
