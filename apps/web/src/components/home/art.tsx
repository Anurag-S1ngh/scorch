/**
 * Original flat illustrations for the home page: blob characters with dot
 * eyes, small smiles and stick legs, plus coins, hearts, stars, gears and
 * heat-safety props. Each piece is drawn around its own origin.
 *
 * Nesting: <g transform> positions the piece, then optional <g.art-pop>
 * (entrance), <g.bob-*> (idle bob) and <g.sway-*> (idle sway). CSS
 * animations live on inner groups so they never replace the SVG transform
 * attribute that places the piece.
 */

const INK = "#343433";
export const C = {
	blue: "#00B3FF",
	bluePale: "#7FD9FF",
	blueLight: "#C2EEFF",
	red: "#FF3F00",
	yellow: "#FFCE6D",
	yellowDeep: "#FFB938",
	green: "#0AA96A",
	greenLight: "#5CCB97",
	beige: "#F6F4EF",
	stone: "#F2EBE0",
	gray: "#E2D6C5",
	outline: "#B2A79A",
	blush: "#FF8C7A",
	leather: "#C9763A",
};

type Motion = "a" | "b" | "c";
type At = {
	x: number;
	y: number;
	s?: number;
	r?: number;
	/** idle bob loop */
	bob?: Motion;
	/** idle sway loop (rotation about the base) */
	sway?: Motion;
	/** entrance pop delay in ms; omit for no entrance */
	pop?: number;
};

function Place({
	x,
	y,
	s = 1,
	r = 0,
	bob,
	sway,
	pop,
	children,
}: At & { children: React.ReactNode }) {
	let inner = children;
	if (sway) inner = <g className={`sway-${sway}`}>{inner}</g>;
	if (bob) inner = <g className={`bob-${bob}`}>{inner}</g>;
	if (pop !== undefined)
		inner = (
			<g className="art-pop" style={{ animationDelay: `${pop}ms` }}>
				{inner}
			</g>
		);
	return (
		<g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{inner}</g>
	);
}

/* ------------------------------------------------------------ face kit */

function Eyes({
	dx = 18,
	y = 0,
	r = 6,
	blink = "a",
}: {
	dx?: number;
	y?: number;
	r?: number;
	blink?: Motion;
}) {
	return (
		<g className={`blink-${blink}`}>
			<circle cx={-dx} cy={y} r={r} fill={INK} />
			<circle cx={dx} cy={y} r={r} fill={INK} />
			<circle cx={-dx + r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#fff" />
			<circle cx={dx + r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#fff" />
		</g>
	);
}

function Smile({ y = 0, w = 12 }: { y?: number; w?: number }) {
	return (
		<path
			d={`M${-w} ${y} Q0 ${y + w * 1.1} ${w} ${y}`}
			stroke={INK}
			strokeWidth={5}
			strokeLinecap="round"
			fill="none"
		/>
	);
}

function Blush({ dx, y }: { dx: number; y: number }) {
	return (
		<>
			<circle cx={-dx} cy={y} r={8} fill={C.blush} opacity={0.5} />
			<circle cx={dx} cy={y} r={8} fill={C.blush} opacity={0.5} />
		</>
	);
}

/** Two stick legs with little round feet, hip at (±hx, top). */
function Legs({
	hx,
	top,
	len = 46,
	shoe,
}: {
	hx: number;
	top: number;
	len?: number;
	shoe: string;
}) {
	return (
		<>
			<g stroke={INK} strokeWidth={7} strokeLinecap="round" fill="none">
				<path d={`M${-hx} ${top} L${-hx - 6} ${top + len}`} />
				<path d={`M${hx} ${top} L${hx + 8} ${top + len - 2}`} />
			</g>
			<ellipse cx={-hx - 14} cy={top + len + 3} rx={15} ry={8} fill={shoe} />
			<ellipse cx={hx + 18} cy={top + len + 1} rx={15} ry={8} fill={shoe} />
		</>
	);
}

/* ---------------------------------------------------------- characters */

/** Yellow sun blob holding a water bottle. */
export function SunBlob(at: At) {
	return (
		<Place {...at}>
			<Legs hx={24} top={62} shoe={C.red} />
			<g stroke={INK} strokeWidth={7} strokeLinecap="round" fill="none">
				<path d="M-66 18 Q-98 30 -106 4" />
				<path d="M64 12 Q94 4 100 -18" />
			</g>
			{Array.from({ length: 11 }, (_, i) => (
				<rect
					key={i}
					x={-12}
					y={-104}
					width={24}
					height={34}
					rx={12}
					fill={C.yellowDeep}
					transform={`rotate(${i * (360 / 11)})`}
				/>
			))}
			<circle r={74} fill={C.yellow} />
			<ellipse
				cx={-30}
				cy={-38}
				rx={22}
				ry={10}
				fill="#fff"
				opacity={0.45}
				transform="rotate(-38 -30 -38)"
			/>
			<Eyes dx={20} y={-4} r={7} blink="a" />
			<Blush dx={44} y={18} />
			<Smile y={20} w={13} />
			<g transform="translate(96 -74) rotate(12)">
				<rect x={-8} y={-14} width={16} height={14} rx={4} fill={INK} />
				<rect x={-16} y={-2} width={32} height={62} rx={11} fill={C.bluePale} />
				<rect
					x={-16}
					y={20}
					width={32}
					height={13}
					fill="#fff"
					opacity={0.75}
				/>
			</g>
		</Place>
	);
}

/** Blue water drop, waving. */
export function DropBlob(at: At) {
	return (
		<Place {...at}>
			<Legs hx={24} top={100} shoe={C.green} />
			<g stroke={INK} strokeWidth={7} strokeLinecap="round" fill="none">
				<path d="M-74 50 Q-104 62 -112 38" />
				<path d="M74 44 Q106 32 108 4" />
			</g>
			<path
				d="M0,-100 C30,-60 78,-10 78,40 C78,84 44,110 0,110 C-44,110 -78,84 -78,40 C-78,-10 -30,-60 0,-100Z"
				fill={C.blue}
			/>
			<ellipse
				cx={-40}
				cy={16}
				rx={9}
				ry={22}
				fill="#fff"
				opacity={0.45}
				transform="rotate(22 -40 16)"
			/>
			<Eyes dx={20} y={36} r={7} blink="b" />
			<Blush dx={44} y={58} />
			<Smile y={56} w={12} />
		</Place>
	);
}

/** Green cactus with raised arms. */
export function CactusBlob(at: At) {
	return (
		<Place {...at}>
			<Legs hx={20} top={74} len={40} shoe={C.yellowDeep} />
			<rect x={-80} y={-58} width={28} height={66} rx={14} fill={C.green} />
			<rect x={52} y={-40} width={28} height={66} rx={14} fill={C.green} />
			<rect x={-76} y={-14} width={40} height={26} rx={13} fill={C.green} />
			<rect x={36} y={2} width={40} height={26} rx={13} fill={C.green} />
			<rect x={-46} y={-96} width={92} height={180} rx={46} fill={C.green} />
			<g stroke={C.greenLight} strokeWidth={4} strokeLinecap="round">
				<path d="M-20 -70 V-54" />
				<path d="M22 -64 V-48" />
				<path d="M-26 50 V66" />
				<path d="M24 46 V62" />
			</g>
			<circle cx={0} cy={-100} r={11} fill={C.red} />
			<circle cx={-12} cy={-104} r={7} fill={C.red} />
			<circle cx={12} cy={-104} r={7} fill={C.red} />
			<Eyes dx={16} y={-18} r={6} blink="c" />
			<Blush dx={34} y={2} />
			<Smile y={2} w={10} />
		</Place>
	);
}

/** Tomato-red flame blob. */
export function FlameBlob(at: At) {
	return (
		<Place {...at}>
			<Legs hx={20} top={66} len={38} shoe={INK} />
			<path
				d="M0 -96 C22 -66 30 -60 46 -40 C40 -60 44 -70 50 -78 C70 -48 76 -18 76 10 C76 52 42 80 0 80 C-42 80 -76 52 -76 10 C-76 -30 -42 -50 -30 -80 C-24 -60 -16 -54 -8 -50 C-14 -70 -10 -84 0 -96Z"
				fill={C.red}
			/>
			<path
				d="M0 -10 C14 6 34 18 34 40 C34 62 18 74 0 74 C-18 74 -34 62 -34 40 C-34 18 -14 6 0 -10Z"
				fill={C.yellow}
				opacity={0.9}
			/>
			<Eyes dx={18} y={14} r={6.5} blink="b" />
			<Smile y={34} w={10} />
		</Place>
	);
}

/** Pale ice cube with a sleepy-happy face, resting in a cooling tub. */
export function IceBlobInTub(at: At) {
	return (
		<Place {...at}>
			<g transform="translate(0 -60)">
				<rect
					x={-84}
					y={-84}
					width={168}
					height={168}
					rx={40}
					fill={C.bluePale}
				/>
				<rect
					x={-66}
					y={-70}
					width={132}
					height={42}
					rx={21}
					fill={C.blueLight}
				/>
				<Eyes dx={30} y={8} r={8} blink="a" />
				<Blush dx={56} y={32} />
				<Smile y={30} w={14} />
			</g>
			<rect x={-150} y={-4} width={300} height={24} rx={12} fill={C.blue} />
			<path
				d="M-134 18 L134 18 L114 120 Q111 134 97 134 L-97 134 Q-111 134 -114 120Z"
				fill={C.bluePale}
			/>
			<path
				d="M-110 52 Q-88 40 -66 52 T-22 52 T22 52 T66 52 T110 52"
				stroke="#fff"
				strokeWidth={7}
				strokeLinecap="round"
				fill="none"
				opacity={0.85}
			/>
			<rect
				x={-120}
				y={-30}
				width={40}
				height={40}
				rx={10}
				fill="#fff"
				transform="rotate(-14 -100 -10)"
			/>
			<rect
				x={84}
				y={-26}
				width={34}
				height={34}
				rx={9}
				fill="#fff"
				transform="rotate(18 101 -9)"
			/>
		</Place>
	);
}

/* --------------------------------------------------------------- props */

function starPath(R: number, r: number, n = 5) {
	const pts: string[] = [];
	for (let i = 0; i < n * 2; i++) {
		const rad = i % 2 === 0 ? R : r;
		const a = (Math.PI / n) * i - Math.PI / 2;
		pts.push(
			`${(Math.cos(a) * rad).toFixed(2)},${(Math.sin(a) * rad).toFixed(2)}`,
		);
	}
	return `M${pts.join("L")}Z`;
}

export function Star({
	R = 14,
	color = C.yellowDeep,
	...at
}: At & { R?: number; color?: string }) {
	return (
		<Place {...at}>
			<path
				d={starPath(R, R * 0.5)}
				fill={color}
				stroke={color}
				strokeWidth={R * 0.35}
				strokeLinejoin="round"
			/>
		</Place>
	);
}

export function Sparkle({
	R = 12,
	color = C.gray,
	...at
}: At & { R?: number; color?: string }) {
	const k = R * 0.22;
	return (
		<Place {...at}>
			<path
				d={`M0,${-R} Q${k},${-k} ${R},0 Q${k},${k} 0,${R} Q${-k},${k} ${-R},0 Q${-k},${-k} 0,${-R}Z`}
				fill={color}
			/>
		</Place>
	);
}

export function Dot({
	x,
	y,
	r,
	color,
}: {
	x: number;
	y: number;
	r: number;
	color: string;
}) {
	return <circle cx={x} cy={y} r={r} fill={color} />;
}

/** Gold coin with an embossed star; spins every few seconds. */
export function Coin({ spin = "a", ...at }: At & { spin?: Motion }) {
	return (
		<Place {...at}>
			<g className={`coin-spin-${spin}`}>
				<circle r={30} fill={C.yellowDeep} />
				<circle r={23} fill={C.yellow} />
				<path d={starPath(11, 5)} fill={C.yellowDeep} />
				<path
					d="M-18 -14 L-10 -22"
					stroke="#fff"
					strokeWidth={5}
					strokeLinecap="round"
					opacity={0.7}
				/>
			</g>
		</Place>
	);
}

export function Heart({ color = C.red, ...at }: At & { color?: string }) {
	return (
		<Place {...at}>
			<path
				d="M0 26 C-34 4 -40 -10 -40 -20 C-40 -34 -28 -42 -18 -42 C-8 -42 -2 -36 0 -30 C2 -36 8 -42 18 -42 C28 -42 40 -34 40 -20 C40 -10 34 4 0 26Z"
				fill={color}
			/>
			<ellipse
				cx={-20}
				cy={-24}
				rx={8}
				ry={5}
				fill="#fff"
				opacity={0.5}
				transform="rotate(-30 -20 -24)"
			/>
		</Place>
	);
}

/** Speech bubble with an alert mark. */
export function Bubble(at: At) {
	return (
		<Place {...at}>
			<path
				d="M-42 -30 H42 a16 16 0 0 1 16 16 V14 a16 16 0 0 1 -16 16 H-6 L-24 46 L-20 30 H-42 a16 16 0 0 1 -16 -16 V-14 a16 16 0 0 1 16 -16Z"
				fill="#fff"
				stroke={C.gray}
				strokeWidth={3}
			/>
			<rect x={-4} y={-18} width={8} height={24} rx={4} fill={C.red} />
			<circle cy={16} r={5} fill={C.red} />
		</Place>
	);
}

export function Gear({ color = C.gray, ...at }: At & { color?: string }) {
	return (
		<Place {...at}>
			<g className="gear-turn">
				{Array.from({ length: 8 }, (_, i) => (
					<rect
						key={i}
						x={-8}
						y={-36}
						width={16}
						height={18}
						rx={4}
						fill={color}
						transform={`rotate(${i * 45})`}
					/>
				))}
				<circle r={26} fill={color} />
				<circle r={10} fill="#fff" />
			</g>
		</Place>
	);
}

export function Thermometer(at: At) {
	return (
		<Place {...at}>
			<rect
				x={-15}
				y={-74}
				width={30}
				height={116}
				rx={15}
				fill="#fff"
				stroke={C.outline}
				strokeWidth={3}
			/>
			<rect x={-6} y={-36} width={12} height={74} rx={6} fill={C.red} />
			<circle cy={50} r={23} fill={C.red} stroke={C.outline} strokeWidth={3} />
			<circle cx={-7} cy={43} r={6} fill="#fff" opacity={0.5} />
			<g stroke={C.outline} strokeWidth={3} strokeLinecap="round">
				<path d="M15 -50 H24" />
				<path d="M15 -30 H24" />
				<path d="M15 -10 H24" />
			</g>
		</Place>
	);
}

export function Stopwatch(at: At) {
	return (
		<Place {...at}>
			<rect x={-10} y={-62} width={20} height={13} rx={4} fill={INK} />
			<rect x={-4} y={-52} width={8} height={10} fill={INK} />
			<circle r={46} fill="#fff" stroke={INK} strokeWidth={5} />
			<circle r={35} fill={C.beige} />
			<g className="hand-tick">
				<path
					d="M0 0 L16 -24"
					stroke={C.red}
					strokeWidth={6}
					strokeLinecap="round"
				/>
			</g>
			<circle r={6} fill={INK} />
		</Place>
	);
}

export function Tub(at: At) {
	return (
		<Place {...at}>
			<rect
				x={-26}
				y={-58}
				width={30}
				height={30}
				rx={8}
				fill="#fff"
				stroke={C.bluePale}
				strokeWidth={3}
				transform="rotate(-12 -11 -43)"
			/>
			<rect x={-78} y={-38} width={156} height={16} rx={8} fill={C.blue} />
			<path
				d="M-68 -24 L68 -24 L56 40 Q54 50 44 50 L-44 50 Q-54 50 -56 40Z"
				fill={C.bluePale}
			/>
			<path
				d="M-54 2 Q-40 -6 -26 2 T2 2 T30 2 T58 2"
				stroke="#fff"
				strokeWidth={5}
				strokeLinecap="round"
				fill="none"
			/>
		</Place>
	);
}

export function Football(at: At) {
	return (
		<Place {...at}>
			<ellipse rx={44} ry={27} fill={C.leather} />
			<g stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none">
				<path d="M-18 0 H18" />
				<path d="M-10 -6 V6" />
				<path d="M0 -6 V6" />
				<path d="M10 -6 V6" />
				<path d="M-32 -14 Q-36 0 -32 14" />
				<path d="M32 -14 Q36 0 32 14" />
			</g>
		</Place>
	);
}

export function CheckBadge(at: At) {
	return (
		<Place {...at}>
			<circle r={36} fill={C.stone} />
			<path
				d="M-15 1 L-4 12 L17 -12"
				stroke={C.green}
				strokeWidth={10}
				strokeLinecap="round"
				strokeLinejoin="round"
				fill="none"
			/>
		</Place>
	);
}

export function IceCube(at: At) {
	return (
		<Place {...at}>
			<rect x={-28} y={-28} width={56} height={56} rx={15} fill={C.bluePale} />
			<rect
				x={-20}
				y={-21}
				width={40}
				height={14}
				rx={7}
				fill="#fff"
				opacity={0.6}
			/>
		</Place>
	);
}

/* --------------------------------------------------------------- scenes */

/*
 * Hero clusters: viewBox 560 x 520. The side facing the headline stays a
 * little calmer; the outer side is dense and runs off the canvas and the
 * viewport edge.
 */

export function HeroArtLeft({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 560 520" className={className} aria-hidden>
			<Dot x={150} y={170} r={96} color="var(--art-beige)" />
			<Dot x={380} y={370} r={112} color="var(--art-beige)" />
			<Dot x={60} y={430} r={74} color="var(--art-stone)" />
			<Dot x={470} y={110} r={52} color="var(--art-stone)" />
			<Dot x={330} y={40} r={12} color={C.green} />
			<Dot x={200} y={480} r={11} color={C.bluePale} />
			<Dot x={520} y={260} r={9} color={C.gray} />

			<Bubble x={86} y={86} r={-8} pop={200} bob="b" />
			<Coin x={8} y={250} pop={260} spin="a" />
			<Thermometer x={46} y={330} r={-16} pop={320} bob="c" />
			<Heart x={226} y={64} s={0.7} r={-12} pop={380} bob="a" />
			<Gear x={500} y={470} pop={300} />
			<FlameBlob x={150} y={370} s={0.78} pop={420} bob="c" sway="b" />
			<SunBlob x={340} y={228} pop={120} bob="a" sway="a" />
			<Coin x={480} y={78} s={0.8} pop={480} spin="b" />
			<IceCube x={258} y={470} r={14} s={0.75} pop={540} bob="b" />
			<Star x={420} y={42} R={14} pop={560} />
			<Star x={36} y={170} R={10} color={C.yellow} pop={600} />
			<Sparkle x={520} y={190} R={12} color={C.yellowDeep} pop={640} />
			<Star x={300} y={500} R={9} pop={660} />
		</svg>
	);
}

export function HeroArtRight({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 560 520" className={className} aria-hidden>
			<Dot x={420} y={170} r={104} color="var(--art-beige)" />
			<Dot x={170} y={370} r={100} color="var(--art-beige)" />
			<Dot x={520} y={450} r={64} color="var(--art-stone)" />
			<Dot x={90} y={92} r={48} color="var(--art-stone)" />
			<Dot x={250} y={36} r={10} color={C.green} />
			<Dot x={40} y={260} r={9} color={C.red} />
			<Dot x={330} y={500} r={8} color={C.gray} />

			<CheckBadge x={92} y={92} s={0.9} pop={200} bob="b" />
			<Coin x={552} y={250} pop={260} spin="c" />
			<Stopwatch x={470} y={74} s={0.85} r={10} pop={320} bob="c" />
			<DropBlob x={250} y={222} pop={120} bob="b" sway="c" />
			<CactusBlob x={460} y={330} s={0.8} pop={420} bob="a" sway="b" />
			<Heart x={70} y={330} s={0.6} r={10} pop={380} bob="c" />
			<Tub x={240} y={470} s={0.7} pop={480} />
			<Football x={70} y={455} r={-24} s={0.8} pop={540} />
			<Gear x={370} y={60} s={0.6} color={C.stone} pop={500} />
			<Coin x={150} y={180} s={0.65} pop={580} spin="b" />
			<Star x={330} y={30} R={13} pop={600} />
			<Star x={30} y={180} R={9} color={C.red} pop={620} />
			<Sparkle x={540} y={370} R={13} pop={640} />
		</svg>
	);
}

export function ScienceArt({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 460 420" className={className} aria-hidden>
			<Dot x={230} y={250} r={170} color="var(--art-beige)" />
			<Dot x={90} y={90} r={14} color={C.green} />
			<CheckBadge x={70} y={180} s={0.9} bob="b" />
			<Thermometer x={392} y={150} r={12} bob="c" />
			<IceBlobInTub x={230} y={250} bob="a" />
			<Coin x={360} y={60} s={0.7} spin="a" />
			<Sparkle x={300} y={46} R={12} color={C.bluePale} />
			<Heart x={120} y={46} s={0.45} r={-10} />
			<Star x={60} y={330} R={10} />
		</svg>
	);
}

/** Small clusters that peek in from the corners of the stat card. */
export function StatArtLeft({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 220 200" className={className} aria-hidden>
			<Dot x={70} y={120} r={74} color="var(--art-on-card)" />
			<Coin x={56} y={100} s={0.9} spin="a" />
			<Star x={140} y={54} R={11} bob="b" />
			<Heart x={132} y={150} s={0.4} r={-12} bob="c" />
			<Dot x={24} y={36} r={7} color={C.green} />
		</svg>
	);
}

export function StatArtRight({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 220 200" className={className} aria-hidden>
			<Dot x={150} y={84} r={74} color="var(--art-on-card)" />
			<Thermometer x={156} y={92} r={14} s={0.9} bob="a" />
			<Sparkle x={68} y={44} R={12} color={C.blue} />
			<Coin x={70} y={150} s={0.55} spin="c" />
			<Dot x={200} y={180} r={6} color={C.red} />
		</svg>
	);
}

export function CtaArt({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 520 200" className={className} aria-hidden>
			<ellipse cx={270} cy={188} rx={240} ry={12} fill={C.green} />
			<path d="M40 188 Q40 120 100 118 Q150 116 156 188Z" fill={C.green} />
			<path
				d="M130 188 Q138 140 180 140 Q218 140 222 188Z"
				fill={C.greenLight}
			/>
			<g stroke={C.gray} strokeWidth={6} strokeLinecap="round" fill="none">
				<path d="M262 188 V120" />
				<path d="M236 120 H288" />
				<path d="M236 120 V70" />
				<path d="M288 120 V70" />
			</g>
			<Football x={196} y={172} s={0.5} r={-18} />
			<Tub x={330} y={164} s={0.5} />
			<SunBlob x={438} y={96} s={0.5} bob="a" sway="a" />
			<Coin x={360} y={44} s={0.45} spin="b" />
			<Heart x={170} y={60} s={0.35} r={-12} bob="b" />
			<Sparkle x={310} y={80} R={10} />
			<Dot x={70} y={70} r={6} color={C.red} />
		</svg>
	);
}
