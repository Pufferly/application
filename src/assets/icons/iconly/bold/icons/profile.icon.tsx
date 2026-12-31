import React from "react";

export const ProfileIcon = React.memo<{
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
			fillRule="evenodd"
			clipRule="evenodd"
			d="M12 2.5a4.9 4.9 0 1 0 0 9.8 4.9 4.9 0 0 0 0-9.8ZM12 14.6c-4.1 0-7.6.65-7.6 3.3 0 2.65 3.48 3.35 7.6 3.35s7.6-.66 7.6-3.31c0-2.66-3.47-3.34-7.6-3.34Z"
		/>
	</svg>
));

ProfileIcon.displayName = "ProfileIcon";