import React from 'react'
import { Link } from 'react-router-dom'
import './HeroSection.css'

const astronautImage = new URL('/images/hero/astronaut.png', import.meta.url).href;

const HeroSection: React.FC = (): React.JSX.Element => {
  const scrollToSection = (sectionId: string): void => {
    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <section id="home" className="nova-hero">
      <div className="hero-overlay" />

      <div className="hero-content">
        <p className="hero-subtitle">Network of Visionary Aspirants</p>
        <h1 className="hero-title">NOVA</h1>
        <p className="hero-tagline">Explore the infinite.</p>
        <button className="hero-cta" onClick={() => scrollToSection('events')}>See Events ↗</button>
      </div>

      <img
        src={astronautImage}
        alt="Astronaut"
        className="astronaut-image"
        loading="eager"
      />

      <div className="planet-glow" />
    </section>
  )
}

export default HeroSection
