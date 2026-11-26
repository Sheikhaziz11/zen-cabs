import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import "./mobile-fixes.css";
// StrictMode intentionally disabled in this local-development build.
// React StrictMode re-runs some effects in development, which is useful for
// debugging but can duplicate API work and make lower-powered laptops run hot.
createRoot(document.getElementById("root")!).render(<App />);
