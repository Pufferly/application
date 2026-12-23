import React, { useId } from "react";

const EDGE = 2;
const DIAMETER = 20;

export const TickCircleIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 24, className }) => {
	const maskId = useId();
	const side = size * DIAMETER / (size - 2 * EDGE);
	const start = 12 - side / 2;

	return (
		<svg
			width={size}
			height={size}
			viewBox={`${start} ${start} ${side} ${side}`}
			fill="none"
			aria-hidden
			className={className}
			xmlns="http://www.w3.org/2000/svg"
		>
			<mask
				id={maskId}
				x={0}
				y={0}
				width={24}
				height={24}
				maskUnits="userSpaceOnUse"
			>
				<path
					fill="white"
					d="M0 0H24V24H0Z"
				/>
				<path
					fill="black"
					d="M16.1798 9C15.8399 8.66023 15.2805 8.66027 14.9406 9L10.8097 13.1299L9.05969 11.3799C8.71974 11.0402 8.16036 11.0402 7.82043 11.3799C7.48043 11.7199 7.48043 12.2701 7.82043 12.6201L10.2003 14.9902C10.3702 15.16 10.5899 15.2401 10.8097 15.2402C11.0396 15.2402 11.2598 15.16 11.4298 14.9902L16.1798 10.2402C16.5198 9.90023 16.5198 9.35 16.1798 9Z"
				/>
			</mask>
			<circle
				cx={12}
				cy={12}
				r={DIAMETER / 2}
				fill="currentColor"
				mask={`url(#${maskId})`}
			/>
		</svg>
	);
});

TickCircleIcon.displayName = "TickCircleIcon";