import { useState } from "react";
import { accountApi } from "@/api/account.api";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";

const PROOF_ERRORS = ["wrong-password", "wrong-name"];

export const useAccountDelete = () => {
	const [isAsking, setIsAsking] = useState(false);
	const [proof, setProof] = useState("");
	const { error, setError, isLoading, send } = useAuthRequest();
	const proofError = error && PROOF_ERRORS.includes(error.code) ? error.code : null;

	const ask = () => {
		setProof("");
		setError(null);
		setIsAsking(true);
	}

	const close = () => {
		if (!isLoading) setIsAsking(false);
	}

	const changeProof = (value: string) => {
		setProof(value);
		setError(null);
	}

	return {
		isAsking, proof, proofError, isLoading, ask, close, changeProof,
		error: proofError ? null : error,
		remove: () => void send(() => accountApi.remove(proof))
	}
}