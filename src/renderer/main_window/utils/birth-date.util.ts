import { MIN_BIRTH_YEAR } from "@/renderer/main_window/constants/sign-up.constant";

const PART_LENGTHS = [2, 2, 4];

export const formatBirthDate = (value: string): string => {
	const parts = value.split(".").map(part => part.replace(/\D/g, ""));
	const result: string[] = [];
	parts.forEach((part, index) => {
		const isLast = index === parts.length - 1;
		let rest = part;
		while (isLast && result.length < 2 && rest.length > PART_LENGTHS[result.length]) {
			const length = PART_LENGTHS[result.length];
			result.push(rest.slice(0, length));
			rest = rest.slice(length);
		}
		if (result.length < PART_LENGTHS.length) result.push(rest.slice(0, PART_LENGTHS[result.length]));
	});
	return result.join(".");
}

export const isoDateOf = (value: string): string | null => {
	const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
	if (!match) return null;
	const iso = `${match[3]}-${match[2]}-${match[1]}`;
	const date = new Date(`${iso}T00:00:00Z`);
	const isReal = !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso);
	return isReal && date.getTime() <= Date.now() && Number(match[3]) >= MIN_BIRTH_YEAR ? iso : null;
}

export const ageOf = (isoDate: string): number => {
	const [year, month, day] = isoDate.split("-").map(Number);
	const today = new Date();
	const monthsPassed = today.getUTCMonth() + 1 - month;
	const hadBirthday = monthsPassed > 0 || monthsPassed === 0 && today.getUTCDate() >= day;
	return today.getUTCFullYear() - year - (hadBirthday ? 0 : 1);
}