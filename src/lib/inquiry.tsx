import { createContext, useContext, useState, type ReactNode } from 'react'

/** Shares the "vehicle of interest" between showroom/detail pages and the contact form. */
const Ctx = createContext<{ interest: string; setInterest: (v: string) => void }>({ interest: '', setInterest: () => {} })

export function InquiryProvider({ children }: { children: ReactNode }) {
  const [interest, setInterest] = useState('')
  return <Ctx.Provider value={{ interest, setInterest }}>{children}</Ctx.Provider>
}

export const useInquiry = () => useContext(Ctx)
