import { setupApi } from "@/api/setup.api";
import { SetupWindow } from "@/renderer/setup_window/app";
import { startWindow } from "@/shared/utils/start-window.util";

void setupApi.get().then(setup => startWindow(<SetupWindow setup={setup} />));