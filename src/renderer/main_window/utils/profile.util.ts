import { Profile } from "@/renderer/main_window/interfaces/account.interface";

export const mainNameOf = ({ minecraftName, nickname }: Profile): string => minecraftName ?? nickname ?? "Pufferly";