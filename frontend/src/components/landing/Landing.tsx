import { useEffect } from 'react';
import Navbar from './Navbar';
import Hero from './Hero';
import StatBar from './StatBar';
import ProblemSection from './ProblemSection';
import BenefitsGrid from './BenefitsGrid';
import HowItWorks from './HowItWorks';
import Footer from './Footer';
import { initSmoothScroll, destroySmoothScroll } from '../../lib/smoothScroll';

export default function Landing() {
  useEffect(() => {
    initSmoothScroll();
    return () => {
      destroySmoothScroll();
    };
  }, []);

  return (
    <div className="min-h-screen" style={{ background: '#041c19' }}>
      <Navbar />
      <Hero />
      <StatBar />
      <ProblemSection />
      <BenefitsGrid />
      <HowItWorks />
      <Footer />
    </div>
  );
}
