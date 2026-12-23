import { createContext, PropsWithChildren, useContext } from "react";
import { useUnreadNewsState } from "@/renderer/main_window/hooks/unread-news.use";
import { UnreadNews } from "@/renderer/main_window/interfaces/news.interface";

const UnreadNewsContext = createContext<UnreadNews>({ slugs: [], isKnown: false, markRead: () => {} });

export const UnreadNewsProvider = ({ children }: PropsWithChildren) => (
	<UnreadNewsContext.Provider value={useUnreadNewsState()}>{children}</UnreadNewsContext.Provider>
);

UnreadNewsProvider.displayName = "UnreadNewsProvider";

export const useUnreadNews = (): UnreadNews => useContext(UnreadNewsContext);