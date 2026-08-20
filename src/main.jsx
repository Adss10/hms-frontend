import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { EntitlementsProvider } from "./context/EntitlementsContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <EntitlementsProvider>
          <App />
        </EntitlementsProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
