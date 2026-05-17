import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// FIXED: avoid non-null assertion on missing #root (clearer crash in misconfigured HTML).
const rootEl = document.getElementById("root");
if (!rootEl) throw new Error('Missing root element with id "root"');
createRoot(rootEl).render(<App />);
