import { CSSProperties } from "react";
import { useItemIcon } from "@/renderer/main_window/hooks/item-icon.use";
import styles from "@/renderer/main_window/widget/instance-icon/instance-icon.module.scss";

const hueOf = (item: string) => [...item].reduce((hue, letter) => (hue * 31 + letter.charCodeAt(0)) % 360, 7);

export const InstanceIconWidget = ({ item, size }: { item: string; size: number }) => {
	const picture = useItemIcon(item);

	if (picture) {
		return (
			<img
				src={picture}
				alt=""
				width={size}
				height={size}
				draggable={false}
				className={styles["instance-icon__picture"]}
			/>
		);
	}
	return (
		<span
			aria-hidden
			className={styles["instance-icon"]}
			style={{ "--instance-icon-hue": hueOf(item), width: size, height: size, fontSize: Math.round(size * 0.45) } as CSSProperties}
		>
			{item.charAt(0).toUpperCase()}
		</span>
	);
}

InstanceIconWidget.displayName = "InstanceIconWidget";