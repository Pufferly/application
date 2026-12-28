import DOMPurify, { Config } from "dompurify";
import { marked } from "marked";

const IMAGE_HOST = "https://cdn.modrinth.com/";

const ALLOWED: Config = {
	ALLOWED_TAGS: [
		"p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6", "b", "strong", "i", "em", "u", "s", "del", "sup", "sub", "code", "pre", "blockquote",
		"ul", "ol", "li", "a", "img", "table", "thead", "tbody", "tr", "th", "td", "span", "div", "center", "details", "summary"
	],
	ALLOWED_ATTR: ["href", "src", "alt", "title", "width", "height"],
	ALLOWED_URI_REGEXP: /^https:/i,
	ALLOW_ARIA_ATTR: false,
	ALLOW_DATA_ATTR: false
}

const showImage = (image: HTMLImageElement) => {
	if (image.src.startsWith(IMAGE_HOST)) {
		image.loading = "lazy";
		image.draggable = false;
	} else {
		image.replaceWith(image.alt);
	}
}

const showLink = (link: HTMLAnchorElement) => {
	if (link.childElementCount === 0 && !link.textContent?.trim()) {
		link.remove();
	} else {
		link.target = "_blank";
		link.rel = "noreferrer";
	}
}

export const packHtmlOf = (text: string): string => {
	const page = new DOMParser().parseFromString(DOMPurify.sanitize(marked.parse(text, { async: false }), ALLOWED), "text/html");
	page.querySelectorAll("img").forEach(showImage);
	page.querySelectorAll("a").forEach(showLink);
	return page.body.innerHTML;
}