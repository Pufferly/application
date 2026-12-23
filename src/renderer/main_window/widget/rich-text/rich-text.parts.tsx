import { TextBlock, TextPart } from "@/renderer/main_window/interfaces/rich-text.interface";
import styles from "@/renderer/main_window/widget/rich-text/rich-text.module.scss";

const Parts = ({ parts }: { parts: TextPart[] }) => parts.map(({ text, isBold, link }, index) => {
	if (isBold) return <strong key={index}>{text}</strong>;
	if (!link) return text;
	return (
		<a
			key={index}
			href={link}
			target="_blank"
			rel="noreferrer"
			className={styles["rich-text__link"]}
		>
			{text}
		</a>
	);
});

Parts.displayName = "RichText.Parts";

const Block = ({ block }: { block: TextBlock }) => {
	if (block.type === "list") {
		return (
			<ul className={styles["rich-text__list"]}>
				{block.items.map((parts, index) => (
					<li key={index}>
						<Parts parts={parts} />
					</li>
				))}
			</ul>
		);
	}
	const Tag = block.type === "heading" ? "h3" : "p";
	return (
		<Tag className={styles[`rich-text__${block.type}`]}>
			<Parts parts={block.parts} />
		</Tag>
	);
}

Block.displayName = "RichText.Block";

export const RichText = { Block }