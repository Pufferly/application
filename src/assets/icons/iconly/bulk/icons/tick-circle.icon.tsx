import React from "react";

export const TickCircleIcon = React.memo<{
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
			opacity={0.4}
			d="M11.9999 1.99976C17.5149 1.99976 21.9999 6.48576 21.9999 11.9998C21.9999 17.5138 17.5149 21.9998 11.9999 21.9998C6.48588 21.9998 1.99988 17.5138 1.99988 11.9998C1.99988 6.48576 6.48588 1.99976 11.9999 1.99976Z"
		/>
		<path
			fill="currentColor"
			d="M16.18 9C15.84 8.66 15.28 8.66 14.94 9L10.81 13.13L9.06 11.38C8.72 11.04 8.16 11.04 7.82 11.38C7.48 11.72 7.48 12.28 7.82 12.62L10.2 14.99C10.54 15.33 11.09 15.33 11.43 14.99L16.18 10.24C16.52 9.9 16.52 9.34 16.18 9Z"
		/>
	</svg>
));

TickCircleIcon.displayName = "TickCircleIcon";