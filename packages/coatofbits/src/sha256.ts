const primes: number[] = [];
for (let n = 2; primes.length < 64; n++)
	if (primes.every((p) => n % p)) primes.push(n);
const fraction = (n: number) => ((n % 1) * 2 ** 32) | 0;
const constants = primes.map((p) => fraction(Math.cbrt(p)));
const initial = primes.slice(0, 8).map((p) => fraction(Math.sqrt(p)));

/** SHA-256 as eight 32-bit words. Web Crypto only offers an async version. */
export function sha256(text: string) {
	const bytes = new TextEncoder().encode(text);
	const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
	padded.set(bytes);
	padded[bytes.length] = 0x80;
	const view = new DataView(padded.buffer);
	view.setUint32(padded.length - 8, Math.floor(bytes.length / 2 ** 29));
	view.setUint32(padded.length - 4, bytes.length * 8);
	const rotate = (n: number, by: number) => (n >>> by) | (n << (32 - by));
	const hash = [...initial];
	const w = new Int32Array(64);
	for (let offset = 0; offset < padded.length; offset += 64) {
		let [a, b, c, d, e, f, g, h] = hash;
		for (let i = 0; i < 64; i++) {
			if (i < 16) w[i] = view.getInt32(offset + i * 4);
			else {
				const x = w[i - 15];
				const y = w[i - 2];
				w[i] =
					w[i - 16] +
					w[i - 7] +
					(rotate(x, 7) ^ rotate(x, 18) ^ (x >>> 3)) +
					(rotate(y, 17) ^ rotate(y, 19) ^ (y >>> 10));
			}
			const t1 =
				h +
				(rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25)) +
				((e & f) ^ (~e & g)) +
				constants[i] +
				w[i];
			const t2 =
				(rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22)) +
				((a & b) ^ (a & c) ^ (b & c));
			[a, b, c, d, e, f, g, h] = [
				(t1 + t2) | 0,
				a,
				b,
				c,
				(d + t1) | 0,
				e,
				f,
				g,
			];
		}
		for (const [i, n] of [a, b, c, d, e, f, g, h].entries())
			hash[i] = (hash[i] + n) | 0;
	}
	return hash.map((n) => n >>> 0);
}
