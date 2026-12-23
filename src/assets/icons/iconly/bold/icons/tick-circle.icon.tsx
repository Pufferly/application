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
			d="M12.0001 2C17.523 2 22.0001 6.47715 22.0001 12C22.0001 17.5228 17.523 22 12.0001 22C6.47727 22 2.00012 17.5228 2.00012 12C2.00012 6.47715 6.47727 2 12.0001 2ZM16.1798 9C15.8399 8.66023 15.2805 8.66027 14.9406 9L10.8097 13.1299L9.05969 11.3799C8.71974 11.0402 8.16036 11.0402 7.82043 11.3799C7.48043 11.7199 7.48043 12.2701 7.82043 12.6201L10.2003 14.9902C10.3702 15.16 10.5899 15.2401 10.8097 15.2402C11.0396 15.2402 11.2598 15.16 11.4298 14.9902L16.1798 10.2402C16.5198 9.90023 16.5198 9.35 16.1798 9Z"
		/>
	</svg>
));

TickCircleIcon.displayName = "TickCircleIcon";