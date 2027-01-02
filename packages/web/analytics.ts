type EventName = "shield-png" | "shield-ansi" | "wallpaper-png" | "github";

export function track(event?: EventName) {
	if (location.hostname !== "coatofbits.com") return;

	const params = new URLSearchParams({
		p: event ?? location.pathname,
		rnd: String(Math.random()),
	});
	if (event) params.set("e", "1");
	else if (document.referrer)
		params.set("r", new URL(document.referrer).origin);

	void fetch(`https://coatofbits.goatcounter.com/count?${params}`, {
		mode: "no-cors",
		credentials: "omit",
		referrerPolicy: "origin",
		keepalive: true,
	}).catch(() => {});
}
