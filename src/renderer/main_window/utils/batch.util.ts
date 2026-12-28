interface Request<Answer> {
	name: string;
	resolve: (answer: Answer | null) => void;
	reject: (error: unknown) => void;
}

export const batched = <Answer>(load: (names: string[]) => Promise<(Answer | null)[]>) => {
	let requests: Request<Answer>[] = [];

	const send = () => {
		const sent = requests;
		requests = [];
		load(sent.map(({ name }) => name))
			.then(answers => sent.forEach(({ resolve }, index) => resolve(answers[index] ?? null)))
			.catch(error => sent.forEach(({ reject }) => reject(error)));
	}

	return (name: string) => new Promise<Answer | null>((resolve, reject) => {
		if (requests.length === 0) setTimeout(send);
		requests.push({ name, resolve, reject });
	});
}