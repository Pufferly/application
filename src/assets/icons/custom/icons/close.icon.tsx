import React from "react";

export const CloseIcon = React.memo<{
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
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			d="M6 6l12 12M18 6L6 18"
		/>
	</svg>
));

CloseIcon.displayName = "CloseIcon";