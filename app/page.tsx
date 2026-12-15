import { Header } from '@/components/landing/Header';
import { HeroSection } from '@/components/landing/HeroSection';
import { ConversationSample } from '@/components/landing/ConversationSample';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { WisemanShowcase } from '@/components/landing/WisemanShowcase';
import { CTASection } from '@/components/landing/CTASection';
import { Footer } from '@/components/landing/Footer';

export default function LandingPage() {
  return (
    <>
      <Header />
      <main>
        <HeroSection />
        <ConversationSample />
        <HowItWorks />
        <WisemanShowcase />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
