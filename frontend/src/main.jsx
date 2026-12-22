import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles/custom.css"; // created in Part 2
import { AuthProvider } from "@/context/AuthContext";
import { InstallProvider } from "@/context/InstallContext";
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <InstallProvider>
          <App />
        </InstallProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);