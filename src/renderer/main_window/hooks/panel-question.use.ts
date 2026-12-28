import { useEffect, useState } from "react";
import { panelApi } from "@/api/panel.api";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { PanelQuestion } from "@/renderer/main_window/interfaces/panel.interface";
import { apiErrorOf } from "@/renderer/main_window/utils/api-error.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

const LIFETIME = 120_000;
const EXPIRED = "sign-in-expired";

export const usePanelQuestion = () => {
	const [question, setQuestion] = useState<PanelQuestion | null>(null);
	const [error, setError] = useState<ApiError | null>(null);
	const { isLoading: isAnswering, load } = useAsyncLoading();

	useEffect(() => {
		const listening = panelApi.onQuestion(next => {
			setError(null);
			setQuestion(next);
		});
		return () => void listening.then(stop => stop());
	}, []);

	useEffect(() => {
		if (!question) return;
		const timer = window.setTimeout(() => setQuestion(null), LIFETIME);
		return () => window.clearTimeout(timer);
	}, [question]);

	const close = () => setQuestion(null);

	const allow = async () => {
		if (!question) return;
		setError(null);
		try {
			await load(() => panelApi.answer(question.id, true));
			close();
		} catch (reason) {
			setError(apiErrorOf(reason));
		}
	}

	const deny = () => {
		if (!question || isAnswering) return;
		panelApi.answer(question.id, false).catch(() => undefined);
		close();
	}

	return { question, error, isExpired: error?.code === EXPIRED, isAnswering, allow, deny, close }
}