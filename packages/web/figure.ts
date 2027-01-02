import { copy, get } from "./dom";
import { imageUrl, markdown } from "./image-url";

export function show(image: HTMLImageElement, svg: string, alt: string) {
	const width = svg.match(/width="(\d+)"/)?.[1];
	image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
	image.style.width = `calc(${width} * var(--qs-px))`;
	image.alt = alt;
}

export function showUrl(code: HTMLElement, url: string) {
	const [, base, file, query] = url.match(/^(.*\/)([^?]*)\??(.*)$/) ?? [];
	const span = (...content: (string | Node)[]) => {
		const element = document.createElement("span");
		element.append(...content);
		return element;
	};
	const quiet = (text: string) => {
		const element = span(text);
		element.className = "quiet";
		return element;
	};
	const params = query ? query.split("&") : [];
	code.replaceChildren(
		quiet(base),
		span(file),
		...params.map((param, i) => {
			const [name, value] = param.split("=");
			return span(quiet(`${i ? "&" : "?"}${name}=`), value);
		}),
	);
}

export function renderFigure(kind: string, svg: string, seed: string) {
	show(get<HTMLImageElement>(`#${kind}`), svg, seed);
	const url = imageUrl(kind, "svg", seed);
	showUrl(get(`#${kind}-url`), url);
	const copyUrl = get(`#copy-${kind}-url`);
	copyUrl.onclick = () => copy(copyUrl, url, "copy url");
	// Scale 1 is too small for most READMEs.
	const readmeUrl = imageUrl(kind, "svg", seed, { scale: "2" });
	const copyMarkdown = get(`#copy-${kind}-markdown`);
	copyMarkdown.onclick = () =>
		copy(copyMarkdown, markdown(seed, readmeUrl), "copy markdown");
}
