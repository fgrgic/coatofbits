export function draw(
	canvas: HTMLCanvasElement,
	pixels: string[],
	width: number,
	scale = 1,
) {
	canvas.width = width * scale;
	canvas.height = (pixels.length / width) * scale;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw Error("Canvas unavailable");
	const colors = new Map<string, number[]>();
	const image = ctx.createImageData(width, pixels.length / width);
	pixels.forEach((hex, i) => {
		if (!hex) return;
		let rgba = colors.get(hex);
		if (!rgba) {
			rgba = [1, 3, 5].map((j) => Number.parseInt(hex.slice(j, j + 2), 16));
			rgba.push(255);
			colors.set(hex, rgba);
		}
		image.data.set(rgba, i * 4);
	});
	ctx.putImageData(image, 0, 0);
	if (scale > 1) {
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(
			canvas,
			0,
			0,
			width,
			image.height,
			0,
			0,
			canvas.width,
			canvas.height,
		);
	}
}

export function download(name: string, data: BlobPart) {
	const link = document.createElement("a");
	link.href = URL.createObjectURL(new Blob([data]));
	link.download = name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function png(
	name: string,
	pixels: string[],
	width: number,
	scale: number,
) {
	const canvas = document.createElement("canvas");
	draw(canvas, pixels, width, scale);
	canvas.toBlob((blob) => {
		if (blob) download(`${name}.png`, blob);
	});
}
