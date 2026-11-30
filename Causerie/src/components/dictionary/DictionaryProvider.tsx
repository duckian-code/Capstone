import { createContext, useCallback, useContext, useRef, useState } from "react";
import type { ReactNode } from "react";

export interface DictionaryRequest { id: number; word: string; }
interface DictionaryContextValue {
    language: string;
    request: DictionaryRequest | null;
    openWord: (word: string) => void;
    consumeRequest: (id: number) => void;
}
const DictionaryContext = createContext<DictionaryContextValue | null>(null);

export function DictionaryProvider({ language, children }: {
    language: string; children: ReactNode;
}) {
    const [request, setRequest] = useState<DictionaryRequest | null>(null);
    const sequence = useRef(0);
    const consumeRequest = useCallback((id: number) => {
        setRequest(previous => previous?.id === id ? null : previous);
    }, []);
    const openWord = useCallback((word: string) => {
        if (!word.trim()) return;
        setRequest({ id: ++sequence.current, word: word.trim() });
    }, []);
    return <DictionaryContext.Provider value={{ language, request, openWord, consumeRequest }}>
        {children}
    </DictionaryContext.Provider>;
}
export function useDictionary(): DictionaryContextValue {
    const value = useContext(DictionaryContext);
    if (!value) throw new Error("useDictionary must be used inside DictionaryProvider.");
    return value;
}
