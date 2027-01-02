import React from "react";

export const PlayIcon = React.memo<{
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
			d="M9.9 8.35C9.9 7.69 10.62 7.29 11.18 7.64L16.73 11.14C17.25 11.47 17.25 12.24 16.73 12.57L11.18 16.07C10.62 16.42 9.9 16.02 9.9 15.36V8.35Z"
		/>
	</svg>
));

PlayIcon.displayName = "PlayIcon";