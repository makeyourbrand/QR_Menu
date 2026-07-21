import XLSX from 'xlsx';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define the data for the sample menu
const data = [
  {
    "Dish Name": "Margherita Pizza",
    "Category": "Pizzas",
    "Price": 299,
    "Description": "Classic sourdough base with rich tomato sauce, fresh mozzarella, and aromatic basil leaves.",
    "Veg": "Veg"
  },
  {
    "Dish Name": "Spicy Pepperoni Pizza",
    "Category": "Pizzas",
    "Price": 399,
    "Description": "Double pepperoni, mozzarella cheese, jalapenos, and hot honey drizzle.",
    "Veg": "Non-Veg"
  },
  {
    "Dish Name": "Truffle Mushroom Pasta",
    "Category": "Pasta",
    "Price": 349,
    "Description": "Creamy wild mushroom sauce infused with white truffle oil and topped with parmesan.",
    "Veg": "Veg"
  },
  {
    "Dish Name": "Classic Chicken Alfredo",
    "Category": "Pasta",
    "Price": 379,
    "Description": "Fettuccine pasta tossed in rich butter, parmesan, cream, and tender grilled chicken breast.",
    "Veg": "Non-Veg"
  },
  {
    "Dish Name": "Classic Caesar Salad",
    "Category": "Salads",
    "Price": 249,
    "Description": "Crispy romaine lettuce, herb croutons, creamy Caesar dressing, and shaved parmesan.",
    "Veg": "Veg"
  },
  {
    "Dish Name": "Double Cheese Smash Burger",
    "Category": "Burgers & Sides",
    "Price": 289,
    "Description": "Two smashed beef patties, cheddar cheese, secret burger sauce, and house pickles on a toasted brioche bun.",
    "Veg": "Non-Veg"
  },
  {
    "Dish Name": "Golden French Fries",
    "Category": "Burgers & Sides",
    "Price": 129,
    "Description": "Crispy salted skin-on fries served with garlic aioli.",
    "Veg": "Veg"
  },
  {
    "Dish Name": "Rich Chocolate Fudge Brownie",
    "Category": "Desserts",
    "Price": 189,
    "Description": "Warm, gooey chocolate fudge brownie served with a scoop of vanilla ice cream.",
    "Veg": "Veg"
  },
  {
    "Dish Name": "Virgin Mojito",
    "Category": "Beverages",
    "Price": 149,
    "Description": "Refreshing blend of fresh lime juice, mint leaves, simple syrup, and sparkling soda.",
    "Veg": "Veg"
  }
];

// Create a new workbook and worksheet
const worksheet = XLSX.utils.json_to_sheet(data);
const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, worksheet, "Menu Template");

// Adjust column widths
const maxLens = {};
data.forEach(row => {
  Object.keys(row).forEach(key => {
    const val = String(row[key] || '');
    maxLens[key] = Math.max(maxLens[key] || key.length, val.length);
  });
});
worksheet['!cols'] = Object.keys(maxLens).map(key => ({
  wch: Math.min(Math.max(maxLens[key] + 4, 10), 50)
}));

// Save the file
const outputPath = path.resolve(__dirname, '../client/public/menu_import_template.xlsx');
XLSX.writeFile(workbook, outputPath);
console.log(`Successfully generated template at: ${outputPath}`);
