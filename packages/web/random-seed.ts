const titles =
	"lord lady prince princess duke duchess king queen earl baron count countess sir dame knight squire mage jester wizard witch bard rogue ranger druid monk cleric paladin scout herald page regent tsar".split(
		" ",
	);
const foods =
	"apple peach pear plum mango kiwi grape melon fig lime lemon berry cherry olive pickle carrot onion bean potato corn taco pizza toast bagel muffin waffle cookie donut cake pie cheese noodle".split(
		" ",
	);
const animals =
	"fox wolf bear hare otter badger moose deer cat dog mouse rat panda koala tiger lion raven owl duck goose hawk swan frog toad newt snake shark whale squid crab moth bee".split(
		" ",
	);

function pick(words: string[]) {
	return words[Math.floor(Math.random() * words.length)];
}

export function randomSeed() {
	return `${pick(titles)}-${pick(Math.random() < 0.5 ? foods : animals)}`;
}
