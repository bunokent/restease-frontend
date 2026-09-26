const ScrollbarStyles = () => (
    <style>{`
        /* ---------- Firefox ---------- */
        [data-scrollbar="fancy"] {
            scrollbar-width: thin;
            scrollbar-color: transparent transparent;
        }
        [data-scrollbar="fancy"][data-scrolling="true"],
        [data-scrollbar="fancy"]:hover {
            scrollbar-color: hsl(var(--border)) transparent;
        }

        /* ---------- WebKit (Chrome, Edge, Safari) ---------- */
        [data-scrollbar="fancy"]::-webkit-scrollbar {
            width: 10px;
            height: 10px;
        }
        [data-scrollbar="fancy"]::-webkit-scrollbar-track {
            background: transparent;
            margin-block: 8px;
        }
        [data-scrollbar="fancy"]::-webkit-scrollbar-thumb {
            background-color: hsl(var(--border));
            border-radius: 9999px;
            border: 2px solid transparent;
            background-clip: content-box;
            opacity: 0;
            transition: opacity 200ms ease, background-color 150ms ease;
        }
        [data-scrollbar="fancy"][data-scrolling="true"]::-webkit-scrollbar-thumb,
        [data-scrollbar="fancy"]:hover::-webkit-scrollbar-thumb {
            opacity: 1;
        }
        [data-scrollbar="fancy"]:hover::-webkit-scrollbar-thumb {
            background-color: hsl(var(--muted-foreground) / 0.5);
        }
        [data-scrollbar="fancy"]::-webkit-scrollbar-thumb:hover {
            background-color: hsl(var(--muted-foreground) / 0.7);
        }
        [data-scrollbar="fancy"]::-webkit-scrollbar-thumb:active {
            background-color: hsl(var(--muted-foreground) / 0.8);
        }
        [data-scrollbar="fancy"]::-webkit-scrollbar-corner {
            background: transparent;
        }

        /* Dark mode: brighter hover for clearer affordance */
        .dark [data-scrollbar="fancy"]:hover::-webkit-scrollbar-thumb {
            background-color: hsl(var(--muted-foreground) / 0.6);
        }
        .dark [data-scrollbar="fancy"]::-webkit-scrollbar-thumb:hover {
            background-color: hsl(var(--muted-foreground) / 0.8);
        }
        .dark [data-scrollbar="fancy"]::-webkit-scrollbar-thumb:active {
            background-color: hsl(var(--muted-foreground));
        }
    `}</style>
)

export default ScrollbarStyles