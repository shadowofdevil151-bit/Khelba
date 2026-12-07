export default function CardAuraShape() {
    return (
        <svg
            className="badge-aura__card-shape"
            viewBox="0 0 1000 500"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
        >
            <path
                className="badge-aura__card-outline"
                d="M82 486c-34 0-58-24-58-58V72c0-34 24-58 58-58h836c34 0 58 24 58 58v356c0 34-24 58-58 58H82Z"
                stroke="var(--aura-edge)"
                strokeWidth="2"
            />
            <path
                className="badge-aura__card-trace"
                d="M82 480c-26 0-44-18-44-44V66c0-26 18-44 44-44h836c26 0 44 18 44 44v370c0 26-18 44-44 44H82Z"
                stroke="var(--aura-mid)"
                strokeWidth="1.5"
            />
        </svg>
    );
}
