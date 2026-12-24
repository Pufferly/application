import { BootstrapWindow } from "@/renderer/bootstrap_window/app";
import { prepareHoliday } from "@/shared/utils/holiday.util";
import { startWindow } from "@/shared/utils/start-window.util";

void startWindow(<BootstrapWindow />, prepareHoliday());