import { Profile } from "@/renderer/main_window/interfaces/account.interface";

export const isInTeam = ({ role }: Profile): boolean => role !== null && role !== "user";
export const mainNameOf = ({ minecraftName, nickname }: Profile): string => minecraftName ?? nickname ?? "Pufferly";