import { useEffect, useState } from "react";

export function useMediaQuery(query: string) {
    const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
    useEffect(() => {
        const media = window.matchMedia(query);
        const update = () => setMatches(window.matchMedia(query).matches);
        update();
        media.addEventListener("change", update);
        // Some embedded webviews report viewport changes before their media-query event.
        window.addEventListener("resize", update);
        return () => {
            media.removeEventListener("change", update);
            window.removeEventListener("resize", update);
        };
    }, [query]);
    return matches;
}
export function useNarrowLayout() {
    return useMediaQuery("(max-width: 700px)");
}
