import { Profile, Provider } from "@/renderer/main_window/interfaces/account.interface";

export const isInTeam = ({ role }: Profile): boolean => role !== null && role !== "user";
export const providerOf = ({ minecraftName }: Profile): Provider => minecraftName ? "microsoft" : "pufferly";
export const mainNameOf = ({ minecraftName, nickname }: Profile): string => minecraftName ?? nickname ?? "Pufferly";