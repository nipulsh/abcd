import { RouterProvider } from "@tanstack/react-router";
import React from "react";
import ReactDOM from "react-dom/client";

import { AuthProvider } from "@/lib/auth";
import { ShopProvider } from "@/lib/shop-context";
import { initColorModeFromStorage, ThemeProvider } from "@/lib/theme-context";
import { router } from "@/router";

import "./index.css";

initColorModeFromStorage();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <ShopProvider>
          <RouterProvider router={router} />
        </ShopProvider>
      </AuthProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
