import { useLayoutEffect, useRef } from "react";
import styles from "@/shared/widget/primitive/whole-pixel-text.module.scss";

interface WholePixelTextProps {
	children: string;
}

export const WholePixelText = ({ children }: WholePixelTextProps) => {
	const ref = useRef<HTMLSpanElement>(null);

	useLayoutEffect(() => {
		const element = ref.current;
		if (!element) return;
		let isActive = true;

		const measure = () => {
			if (!isActive) return;
			element.style.width = "";
			const naturalWidth = parseFloat(getComputedStyle(element).width);
			if (naturalWidth > 0) element.style.width = `${Math.ceil(naturalWidth / 2) * 2}px`;
		}
		const observer = new ResizeObserver(() => {
			if (!element.style.width) measure();
		});

		measure();
		observer.observe(element);
		void document.fonts.ready.then(measure);
		return () => {
			isActive = false;
			observer.disconnect();
		}
	}, [children]);

	return (
		<span
			ref={ref}
			className={styles["whole-pixel-text"]}
			data-whole-pixel=""
		>
			{children}
		</span>
	);
}