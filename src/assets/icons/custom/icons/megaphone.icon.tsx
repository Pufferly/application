import React from "react";

export const MegaphoneIcon = React.memo<{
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
			d="M9.5 6H6.5a4.5 4.5 0 0 0 0 9h3V6ZM11 6.1v8.8l5.9 3.3c1 .6 2.1-.1 2.1-1.2V4c0-1.1-1.1-1.8-2.1-1.2L11 6.1ZM5.5 16.5h4l.9 3.3a1.4 1.4 0 0 1-1.3 1.7H7.6a1.4 1.4 0 0 1-1.3-1l-.8-4Z"
		/>
		<path
			stroke="currentColor"
			strokeWidth={1.8}
			strokeLinecap="round"
			d="M21.3 8.3a3.6 3.6 0 0 1 0 4.4"
		/>
	</svg>
));

MegaphoneIcon.displayName = "MegaphoneIcon";