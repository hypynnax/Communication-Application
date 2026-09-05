import GlowBackground from "@/components/Common/GlowBackground";
import Navbar from "@/components/Base/Navbar";
import Hero from "@/components/Sections/Hero";
import Features from "@/components/Sections/Features";
import Footer from "@/components/Base/Footer";
import Container from "@/components/Base/Container";

export default function Home() {
  return (
    <>
      <GlowBackground />
      <Navbar />
      <Hero />
      <Container>
        <Features />
      </Container>
      <Footer />
    </>
  );
}
