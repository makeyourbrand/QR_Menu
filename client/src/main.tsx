import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { initPwa } from "./lib/pwa";
import { installUltraDemo } from "./lib/ultra-demo";

installUltraDemo(); // preview links only: ?demo=ultra
initPwa();

createRoot(document.getElementById("root")!).render(<App />);
