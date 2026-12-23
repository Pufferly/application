import { blocksOf } from "@/renderer/main_window/utils/rich-text.util";
import styles from "@/renderer/main_window/widget/rich-text/rich-text.module.scss";
import { RichText } from "@/renderer/main_window/widget/rich-text/rich-text.parts";

export const RichTextWidget = ({ text }: { text: string }) => (
	<div className={styles["rich-text"]}>
		{blocksOf(text).map((block, index) => (
			<RichText.Block
				key={index}
				block={block}
			/>
		))}
	</div>
);

RichTextWidget.displayName = "RichTextWidget";