import { App } from "@/renderer/main_window/app";
import { loadWindow } from "@/renderer/main_window/utils/loading.util";
import { startWindow } from "@/shared/utils/start-window.util";

void startWindow(<App />, loadWindow());