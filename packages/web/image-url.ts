export function imageUrl(
	kind: string,
	format: string,
	seed: string,
	options: Record<string, string> = {},
) {
	// Parentheses would end a Markdown image early.
	const path = encodeURIComponent(seed)
		.replaceAll("(", "%28")
		.replaceAll(")", "%29");
	const query = new URLSearchParams(options).toString();
	return `https://coatofbits.com/v0/${kind}/${path}.${format}${query && `?${query}`}`;
}

export function markdown(seed: string, url: string) {
	return `![${seed.replace(/[\\[\]]/g, "\\$&")}](${url})`;
}
