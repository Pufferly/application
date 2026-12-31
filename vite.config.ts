import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const renderersRoot = path.resolve(import.meta.dirname, "src/renderer");

export default defineConfig({
	root: renderersRoot,
	envDir: import.meta.dirname,
	plugins: [react()],
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "src")
		},
		dedupe: ["react", "react-dom", "three", "skinview3d"]
	},
	optimizeDeps: {
		include: ["skinview3d"],
		exclude: ["@pufferly/skin-viewer"]
	},
	build: {
		outDir: path.resolve(import.meta.dirname, "dist"),
		emptyOutDir: true,
		rolldownOptions: {
			input: {
				bootstrap: path.resolve(renderersRoot, "bootstrap_window/index.html"),
				main: path.resolve(renderersRoot, "main_window/index.html"),
				setup: path.resolve(renderersRoot, "setup_window/index.html")
			}
		}
	},
	clearScreen: false,
	server: {
		port: 5170,
		strictPort: true,
		watch: {
			ignored: ["**/src-tauri/**", "!**/node_modules/@pufferly/skin-viewer/**"]
		}
	}
});