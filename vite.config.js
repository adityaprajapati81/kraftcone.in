import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    // The Django backend folder is not part of the website: don't watch its files
    watch: { ignored: ["**/work-scheduler-backend/**"] },

    // While testing on your computer (npm run dev), send /api/... to the PHP server
    // started with:  php -S 127.0.0.1:8000 public/api/index.php
    // (On Hostinger the api/ folder is on the same website, so this isn't needed there.)
    // /django-api/... goes to the Django backend (work-scheduler-backend/, port 8001): it keeps
    // the shoot data clients send from "My Projects". (On the live site: VITE_DJANGO_API_URL.)
    proxy: {
      "/api": "http://127.0.0.1:8000",
      "/django-api": {
        target: "http://127.0.0.1:8001",
        rewrite: (path) => path.replace(/^\/django-api/, "/api"),
        // Django not running → say so clearly (instead of an empty "error 500")
        configure: (proxy) => {
          proxy.on("error", (err, req, res) => {
            if (res.headersSent || res.writableEnded) return;
            res.writeHead(503, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({
                error:
                  "The Django server is not running on port 8001 (" + err.code + "). " +
                  "Start it with  npm run local  (or: python manage.py runserver  in work-scheduler-backend).",
              })
            );
          });
        },
      },
    },
  },
});
