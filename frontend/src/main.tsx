import ReactDOM from "react-dom/client";
// Shared styles first, so a component's own stylesheet can override them.
import "./index.css";
import "./styles/theme.css";
import "./styles/base.css";
import "./styles/primitives.css";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
