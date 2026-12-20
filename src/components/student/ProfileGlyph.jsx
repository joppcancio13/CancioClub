import React, { useId } from "react";

// v91 — ícones do Perfil: preenchidos em prata (o mesmo degradê das pastilhas e da carteirinha), dentro de
// um quadrado escuro arredondado com um brilho sutil em cima. Substituem o traço fino num círculo, que
// ficava simples demais. Grade 48. "D" é o tom do fundo do quadrado, usado nos recortes.
const D = "#0D0F14";
const G = {
    chart: (s) => <>
        <rect x="7" y="28" width="9" height="13" rx="2.5" fill={s} opacity=".55" />
        <rect x="19.5" y="20" width="9" height="21" rx="2.5" fill={s} opacity=".8" />
        <rect x="32" y="9" width="9" height="32" rx="2.5" fill={s} />
    </>,
    trophy: (s) => <>
        <path d="M13 11H8.5a5.5 5.5 0 0 0 5.5 9M35 11h4.5a5.5 5.5 0 0 1-5.5 9" fill="none" stroke={s} strokeWidth="3" strokeLinecap="round" />
        <path d="M13 7h22v11a11 11 0 0 1-22 0Z" fill={s} />
        <path d="M21 13l2 4 4 .5-3 2.8.8 4.2-3.8-2-3.8 2 .8-4.2-3-2.8 4-.5Z" transform="translate(3 -1) scale(.9)" fill={D} opacity=".55" />
        <rect x="22" y="28" width="4" height="6" fill={s} />
        <rect x="14" y="34" width="20" height="6" rx="2.5" fill={s} />
    </>,
    target: (s) => <>
        <circle cx="22" cy="26" r="16" fill="none" stroke={s} strokeWidth="3.2" opacity=".55" />
        <circle cx="22" cy="26" r="9.5" fill="none" stroke={s} strokeWidth="3.2" opacity=".8" />
        <circle cx="22" cy="26" r="3.6" fill={s} />
        <path d="M22 26L38 10" stroke={s} strokeWidth="3" strokeLinecap="round" />
        <path d="M33 8l5 2 2 5-3.5.2L32.8 11.5Z" fill={s} />
    </>,
    camera: (s) => <>
        <path d="M16.5 14l3-5h9l3 5Z" fill={s} />
        <rect x="6" y="13.5" width="36" height="26" rx="6" fill={s} />
        <circle cx="24" cy="26.5" r="8.5" fill={D} />
        <circle cx="24" cy="26.5" r="5" fill={s} />
        <circle cx="36" cy="19" r="1.8" fill={D} />
    </>,
    medal: (s) => <>
        <path d="M13 5h8l6 14h-8Z" fill={s} opacity=".55" />
        <path d="M35 5h-8l-6 14h8Z" fill={s} opacity=".8" />
        <circle cx="24" cy="30" r="12" fill={s} />
        <path d="M24 23.5l2 4.2 4.6.6-3.4 3.1.9 4.5-4.1-2.3-4.1 2.3.9-4.5-3.4-3.1 4.6-.6Z" fill={D} opacity=".7" />
    </>,
    star: (s) => <>
        <path d="M24 4.5l5.9 12.6 13.7 1.6-10.1 9.4 2.7 13.6L24 35l-12.2 6.7 2.7-13.6L4.4 18.7l13.7-1.6Z" fill={s} />
        <path d="M24 12l3.3 7 7.6.9-5.6 5.2 1.5 7.5L24 28.9l-6.8 3.7 1.5-7.5-5.6-5.2 7.6-.9Z" fill={D} opacity=".28" />
    </>,
    book: (s) => <>
        <rect x="9" y="6" width="30" height="36" rx="4.5" fill={s} />
        <rect x="14" y="6" width="3" height="36" fill={D} opacity=".55" />
        <rect x="21" y="14" width="12" height="3" rx="1.5" fill={D} opacity=".6" />
        <rect x="21" y="21" width="9" height="3" rx="1.5" fill={D} opacity=".6" />
    </>,
    calendar: (s) => <>
        <rect x="6" y="10" width="36" height="31" rx="6" fill={s} />
        <rect x="6" y="10" width="36" height="9" rx="4" fill={D} opacity=".35" />
        <rect x="14" y="6" width="4" height="9" rx="2" fill={s} />
        <rect x="30" y="6" width="4" height="9" rx="2" fill={s} />
        {[[13, 24], [21.5, 24], [30, 24], [13, 31.5], [21.5, 31.5]].map(([x, y]) => <rect key={x + "-" + y} x={x} y={y} width="5" height="4.5" rx="1.4" fill={D} opacity=".6" />)}
        <rect x="30" y="31.5" width="5" height="4.5" rx="1.4" fill={D} />
    </>,
    route: (s) => <>
        <path d="M12 37c0-9 9-8 13-11s5-7 3-10-1-6 6-6" fill="none" stroke={s} strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0.1 0" />
        <circle cx="12" cy="37" r="5" fill={D} stroke={s} strokeWidth="3" />
        <path d="M36 4a6.5 6.5 0 0 1 6.5 6.5c0 5-6.5 11-6.5 11s-6.5-6-6.5-11A6.5 6.5 0 0 1 36 4Z" fill={s} />
        <circle cx="36" cy="10.5" r="2.4" fill={D} />
    </>,
    flame: (s) => <>
        <path d="M24 4c2 7 12 11 12 23a12 12 0 0 1-24 0c0-6 3-9 5-11 0 4 2 6 4 6-1-7 1-13 3-18Z" fill={s} />
        <path d="M24 26c1 3 5 4 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9Z" fill={D} opacity=".45" />
    </>,
    card: (s) => <>
        <rect x="4" y="11" width="40" height="27" rx="5" fill={s} />
        <rect x="9" y="17" width="9" height="7" rx="1.8" fill={D} opacity=".55" />
        <rect x="9" y="29" width="18" height="3" rx="1.5" fill={D} opacity=".5" />
        <circle cx="35" cy="21" r="4.5" fill="none" stroke={D} strokeWidth="2" opacity=".5" />
    </>,
    seal: (s) => <>
        <circle cx="24" cy="24" r="19" fill="none" stroke={s} strokeWidth="2.6" opacity=".7" />
        <circle cx="24" cy="24" r="12.5" fill={s} />
        <g fill="none" stroke={D} strokeWidth="1.5" opacity=".55"><ellipse cx="24" cy="24" rx="5.5" ry="12.5" /><path d="M24 11.5v25M12.3 19.5h23.4M11.5 24h25M12.3 28.5h23.4" /></g>
        <circle cx="5" cy="24" r="1.6" fill={s} /><circle cx="43" cy="24" r="1.6" fill={s} />
    </>,
    userPlus: (s) => <>
        <circle cx="19" cy="16" r="8" fill={s} />
        <path d="M4 40c1-8.5 7-13 15-13s14 4.5 15 13Z" fill={s} />
        <path d="M39 18v12M33 24h12" stroke={s} strokeWidth="3.4" strokeLinecap="round" />
    </>,
    build: (s) => <>
        <rect x="4" y="19" width="5" height="12" rx="2" fill={s} opacity=".7" />
        <rect x="9" y="14" width="6" height="22" rx="2.5" fill={s} />
        <rect x="15" y="23" width="12" height="4" rx="2" fill={s} opacity=".8" />
        <rect x="27" y="14" width="6" height="22" rx="2.5" fill={s} />
        <rect x="33" y="19" width="4" height="12" rx="2" fill={s} opacity=".7" />
        <circle cx="38" cy="10" r="8" fill={D} />
        <path d="M38 5.5v9M33.5 10h9" stroke={s} strokeWidth="3" strokeLinecap="round" />
    </>,
    together: (s) => <>
        <circle cx="30" cy="16" r="5.5" fill={s} opacity=".65" />
        <path d="M26 25.6c1.3-.4 2.6-.6 4-.6 5.8 0 10 4.6 10 11H30.5c0-4-1.6-7.7-4.5-10.4z" fill={s} opacity=".65" />
        <circle cx="18" cy="17" r="6.5" fill={s} />
        <path d="M6 38c0-7.2 5.4-12.5 12-12.5S30 30.8 30 38z" fill={s} />
    </>,
    gear: (s) => <>
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x="21" y="3.5" width="6" height="10" rx="2" fill={s} transform={`rotate(${i * 45} 24 24)`} />)}
        <circle cx="24" cy="24" r="13.5" fill={s} />
        <circle cx="24" cy="24" r="5.5" fill={D} />
    </>,
};

function ProfileGlyph({ name, size = 44 }) {
    const id = "pg" + useId().replace(/:/g, "");
    const draw = G[name];
    return (
        <span aria-hidden="true" style={{ flex: "none", width: size, height: size, borderRadius: size * 0.32, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(150deg, #20242D 0%, #12151B 55%, #0D0F14 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.10), inset 0 0 0 1px #262B34, 0 6px 14px -8px rgba(0,0,0,.8)" }}>
            <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 48 48">
                <defs>
                    <linearGradient id={id} x1="6" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
                        <stop offset="0" stopColor="#FFFFFF" />
                        <stop offset=".55" stopColor="#C3CCDA" />
                        <stop offset="1" stopColor="#7E889A" />
                    </linearGradient>
                </defs>
                {draw ? draw(`url(#${id})`) : <circle cx="24" cy="24" r="10" fill={`url(#${id})`} />}
            </svg>
        </span>
    );
}

export { ProfileGlyph };
