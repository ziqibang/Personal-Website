#ifdef GL_ES
precision highp float;
#endif

uniform vec2 iResolution;
uniform float iTime;
uniform vec2 iMouse;

varying vec2 vTexCoord;

#define PI  3.14159265359
#define TAU 6.28318530718

//Palette
const vec3 NAVY   = vec3(0.02, 0.03, 0.10);
const vec3 COBALT = vec3(0.10, 0.20, 0.70);
const vec3 TURQ   = vec3(0.25, 0.90, 1.00);
const vec3 TEAL   = vec3(0.08, 0.55, 0.60);
const vec3 TAN    = vec3(1.00, 0.80, 0.55);
const vec3 GOLD   = vec3(1.00, 0.78, 0.25);
const vec3 WHITE  = vec3(1.00, 0.97, 0.92);
const vec3 ORANGE = vec3(1.00, 0.45, 0.12);
const vec3 PINK   = vec3(1.00, 0.62, 0.66);

float AA;    // pixel-size softness
float BLUR;  // extra softness (never zero in this version)

float fill(float d) {
	float s = AA + BLUR;
	return 1.0 - smoothstep(-s, s, d);
}

mat2 rot(float a) {
	float c = cos(a), s = sin(a);
	return mat2(c, s, -s, c);
}

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
	float v = 0.0, amp = 0.5;
	for (int i = 0; i < 5; i++) {
		v += amp * vnoise(p);
		p = rot(0.5) * p * 2.03 + 7.1;
		amp *= 0.5;
	}
	return v;
}

// Smooth, seamless version of the tile fold
float sfold(float x, float k) {
	float a0 = acos(k);
	return (acos(k * cos(TAU * x)) - a0) / (PI - 2.0 * a0) * 0.5;
}

// Shapes
float sdStar(vec2 p, float r, float n, float m) {
	float an = PI / n;
	float en = PI / m;
	vec2 acs = vec2(cos(an), sin(an));
	vec2 ecs = vec2(cos(en), sin(en));
	float bn = mod(atan(p.x, p.y), 2.0 * an) - an;
	p = length(p) * vec2(cos(bn), abs(sin(bn)));
	p -= r * acs;
	p += ecs * clamp(-dot(p, ecs), 0.0, r * acs.y / ecs.y);
	return length(p) * sign(p.x);
}

float sdFlower(vec2 p, float r, float petals) {
	float a = atan(p.y, p.x);
	return length(p) - r * (0.6 + 0.4 * abs(cos(a * petals * 0.5)));
}

float sdVesica(vec2 p, float r, float d) {
	p = abs(p);
	float b = sqrt(r * r - d * d);
	return ((p.y - b) * d > p.x * b) ? length(p - vec2(0.0, b))
	                                 : length(p - vec2(-d, 0.0)) - r;
}

float sdArc(vec2 p, vec2 sc, float ra, float rb) {
	p.x = abs(p.x);
	return ((sc.y * p.x > sc.x * p.y) ? length(p - sc * ra)
	                                  : abs(length(p) - ra)) - rb;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
	vec2 pa = p - a, ba = b - a;
	float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
	return length(pa - ba * h);
}

vec3 tileCell(vec2 w, float alt) {
	vec3 col = NAVY;

	float diamond = (w.x + w.y - 0.5) * 0.70710678;
	col = mix(col, COBALT, fill(diamond));

	// Corner medallion
	vec2 k = w - vec2(0.5);
	float vine = abs(length(k) - 0.19) - 0.016;
	col = mix(col, TURQ, 0.9 * fill(vine));

	vec2 sc = vec2(sin(2.2), cos(2.2));
	float hook = min(sdArc(rot(2.0) * (w    - vec2(0.43, 0.27)), sc, 0.04, 0.011),
	                 sdArc(rot(2.0) * (w.yx - vec2(0.43, 0.27)), sc, 0.04, 0.011));
	col = mix(col, TURQ, 0.9 * fill(hook));

	vec2 lp1 = w - vec2(0.5, 0.2);
	vec2 lp2 = w.yx - vec2(0.5, 0.2);
	col = mix(col, TURQ, 0.9 * fill(min(sdVesica(lp1, 0.10, 0.07), sdVesica(lp2, 0.10, 0.07))));
	col = mix(col, GOLD, fill(min(sdVesica(lp1, 0.05, 0.035), sdVesica(lp2, 0.05, 0.035))));
	col = mix(col, GOLD, fill(sdFlower(k, 0.08, 8.0)));
	col = mix(col, TURQ, fill(length(k) - 0.022));

	// Valley flowers
	vec2 fdir = 0.29 * vec2(0.9239, 0.3827);
	vec2 fp1 = w - fdir;
	vec2 fp2 = w.yx - fdir;
	col = mix(col, WHITE, 0.9 * fill(min(sdFlower(fp1, 0.036, 5.0), sdFlower(fp2, 0.036, 5.0))));
	col = mix(col, PINK,  fill(min(length(fp1), length(fp2)) - 0.011));

	// Central rosette, colors drifting between rings
	col = mix(col, TEAL, 0.9 * fill(sdStar(w, 0.17, 8.0, 4.0)));
	col = mix(col, mix(WHITE, GOLD, alt),   fill(sdFlower(w, 0.11, 8.0)));
	col = mix(col, mix(ORANGE, TURQ, alt),  fill(sdFlower(w, 0.05, 8.0)));
	col = mix(col, mix(TURQ, ORANGE, alt),  fill(length(w) - 0.015));

	float star  = sdStar(w, 0.30, 8.0, 4.0);
	float strap = min(abs(star), abs(diamond));
	strap = min(strap, sdSegment(w,    vec2(0.30, 0.0), vec2(0.5, 0.0)));
	strap = min(strap, sdSegment(w.yx, vec2(0.30, 0.0), vec2(0.5, 0.0)));
	col = mix(col, NAVY * 0.6, 0.5 * fill(strap - 0.036));
	col = mix(col, TAN, 0.9 * fill(strap - 0.022));

	// Painterly variation instead of hard chips
	col *= 0.86 + 0.28 * vnoise(w * 14.0 + iTime * 0.05);

	// Light bleeding out of the strapwork and vines
	float glowR = 0.04 + BLUR * 1.5;
	col += GOLD * 0.40 * exp(-max(strap - 0.022, 0.0) / glowR);
	col += TURQ * 0.15 * exp(-max(vine, 0.0) / glowR);

	return col;
}

vec3 sampleTile(float a, float L, float seg, float k) {
	vec2 w = vec2(sfold(a / seg, k), sfold(L, k));
	float alt = smoothstep(0.2, 0.8, 0.5 + 0.5 * cos(PI * L));
	return tileCell(w, alt);
}

void main() {
	vec2 uv = vTexCoord * 2.0 - 1.0;
	uv.x *= iResolution.x / iResolution.y;

	vec2 m = clamp(iMouse / iResolution, 0.0, 1.0);
	float N = 6.0 + 2.0 * floor(m.x * 5.999);
	float fogAmt = mix(0.2, 0.95, m.y);

	float t = iTime;
	float px = 2.0 / iResolution.y;

	// warp
	vec2 warp = vec2(fbm(uv * 2.0 + vec2(3.1, t * 0.04)),
	                 fbm(uv * 2.0 + vec2(-t * 0.05, 8.7))) - 0.5;
	uv += warp * 0.08;

	float seg  = TAU / N;
	float spin = t * 0.03;
	float r = max(length(uv), 1e-4);
	float a = atan(uv.y, uv.x) + spin;

	// focus
	float n = fbm(uv * 1.4 + vec2(t * 0.05, -t * 0.035));
	float wave = 0.5 + 0.5 * sin(log(r) * 1.6 - t * 0.35 + n * 3.5);
	float th = 1.0 - fogAmt;
	float dissolve = smoothstep(th - 0.3, th + 0.3, wave + (n - 0.5) * 0.6);

	BLUR = 0.04 + 0.15 * dissolve * dissolve;   // never crisp
	AA = 1.5 * px / (r * seg);
	float k = 0.97 - 0.12 * dissolve;           // fold rounds off as it dissolves

	// tiles with prism fringes
	float L = log(r) / seg - t * 0.08;
	float disp = 0.01 + 0.05 * dissolve;
	vec3 tile;
	tile.r = sampleTile(a, L - disp, seg, k).r;
	tile.g = sampleTile(a, L,        seg, k).g;
	tile.b = sampleTile(a, L + disp, seg, k).b;

	// atmosphere
	float drift = 0.5 + 0.5 * sin(t * 0.07);
	vec3 field = mix(COBALT * 0.7, TEAL * 0.9, smoothstep(0.05, 0.9, r + (n - 0.5) * 0.5));
	field = mix(field, mix(GOLD, PINK, drift) * 0.55, smoothstep(0.8, 1.7, r + (n - 0.5) * 0.6));

	vec3 col = mix(tile, mix(field, tile, 0.3), dissolve * 0.85);
	col = mix(col, field * 1.2, smoothstep(0.45, 0.12, r) * 0.5);

	// center
	AA = 1.5 * px;
	float breathe = 0.5 + 0.5 * sin(t * 0.6);
	BLUR = 0.015 + 0.03 * breathe;
	vec2 cp = rot(spin) * uv;
	float cr = length(cp);
	vec3 jewel = mix(TEAL, TURQ, smoothstep(0.17, 0.05, cr));
	jewel = mix(jewel, WHITE,  fill(sdFlower(cp, 0.105, N)));
	jewel = mix(jewel, GOLD,   fill(sdFlower(cp, 0.065, 8.0)));
	jewel = mix(jewel, ORANGE, fill(sdFlower(cp, 0.05, 6.0)));
	jewel = mix(jewel, TURQ,   fill(cr - 0.015));
	jewel *= 0.9 + 0.2 * vnoise(cp * 40.0 + t * 0.1);

	float js = sdStar(cp, 0.18, N, 4.0);
	col = mix(col, jewel, fill(js));
	col += GOLD * 0.35 * exp(-abs(js) / (0.025 + BLUR));
	col += mix(WHITE, GOLD, 0.4) * 0.6 * exp(-cr * cr / (0.004 + 0.01 * breathe));

	// Tone, vignette, anti-banding grain
	col = 1.0 - exp(-col * 1.5);
	vec2 vq = vTexCoord * 2.0 - 1.0;
	col *= 1.0 - 0.1 * dot(vq, vq);
	col += (hash21(gl_FragCoord.xy + fract(t) * 317.0) - 0.5) * (2.0 / 255.0);

	gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}