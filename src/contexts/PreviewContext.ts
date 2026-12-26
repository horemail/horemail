import { createContext, useContext } from 'react'

/** Hanya true pada build pratinjau satu-file (tidak ada URL yang bisa diketik). */
export const PreviewContext = createContext(false)
export const usePreview = () => useContext(PreviewContext)
