import { useEffect } from 'react'
import { Hero } from '../sections/Hero'
import { Showroom } from '../sections/Showroom'
import { About } from '../sections/About'
import { Principles } from '../sections/Principles'
import { Contact } from '../sections/Contact'

export function Home() {
  useEffect(() => { document.title = 'Safe Auto Aargau · Occasionen in Schinznach-Bad (Konzept)' }, [])
  return (
    <>
      <Hero />
      <Showroom />
      <About />
      <Principles />
      <Contact />
    </>
  )
}
