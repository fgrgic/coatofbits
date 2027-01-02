export function get<T extends HTMLElement = HTMLElement>(selector: string) {
	const element = document.querySelector<T>(selector);
	if (!element) throw Error(selector);
	return element;
}

export async function copy(label: HTMLElement, value: string, caption: string) {
	try {
		await navigator.clipboard.writeText(value);
		label.textContent = "copied";
		setTimeout(() => {
			label.textContent = caption;
		}, 1000);
	} catch {
		window.prompt("copy", value);
	}
}
