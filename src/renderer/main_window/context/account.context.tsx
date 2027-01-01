import { createContext, PropsWithChildren, useContext } from "react";
import { accountApi } from "@/api/account.api";
import { AccountState } from "@/renderer/main_window/interfaces/account.interface";
import { useBackendState } from "@/shared/hooks/backend-state.use";

const UNKNOWN: AccountState = { isKnown: false, profile: null, skin: null, skinId: null, skinModel: null, ended: null, terms: null }

const AccountContext = createContext(UNKNOWN);

export const AccountProvider = ({ children }: PropsWithChildren) => (
	<AccountContext.Provider value={useBackendState(accountApi, UNKNOWN)}>{children}</AccountContext.Provider>
);

AccountProvider.displayName = "AccountProvider";

export const useAccount = (): AccountState => useContext(AccountContext);