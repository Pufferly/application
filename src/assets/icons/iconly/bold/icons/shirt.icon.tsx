import React from "react";

export const ShirtIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 24, className }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="none"
		aria-hidden
		className={className}
		xmlns="http://www.w3.org/2000/svg"
	>
		<path
			fill="currentColor"
			d="M8.19995 3C8.56995 3 8.82995 3.25 8.90995 3.61C9.22995 5.04 10.45 6.05 12 6.05C13.55 6.05 14.77 5.04 15.09 3.61C15.17 3.25 15.43 3 15.8 3C16.18 3 16.54 3.12 16.86 3.35L21.69 6.78C22.28 7.2 22.42 7.99 22.02 8.59L20.2299 11.28C19.84 11.87 19.0499 12.03 18.4499 11.66L17.7 11.2V18.65C17.7 20.15 16.8499 21 15.3499 21H8.64995C7.14995 21 6.29995 20.15 6.29995 18.65V11.2L5.54995 11.66C4.94995 12.03 4.15995 11.87 3.76995 11.28L1.97995 8.59C1.57995 7.99 1.71995 7.2 2.30995 6.78L7.13995 3.35C7.45995 3.12 7.81995 3 8.19995 3Z"
		/>
	</svg>
));

ShirtIcon.displayName = "ShirtIcon";