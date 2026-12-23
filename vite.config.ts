import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [react()],
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "src")
		}
	},
	clearScreen: false,
	server: {
		port: 5170,
		strictPort: true,
		watch: {
			ignored: ["**/src-tauri/**"]
		}
	}
});