import Hero from "@/components/home/Hero";
import WeaveMarquee from "@/components/home/WeaveMarquee";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import RailSection from "@/components/home/RailSection";
import FabricExperience from "@/components/home/FabricExperience";
import StudioTeaser from "@/components/home/StudioTeaser";
import ThreadStory from "@/components/home/ThreadStory";
import ShadeSelector from "@/components/home/ShadeSelector";
import Occasions from "@/components/home/Occasions";
import Reviews from "@/components/home/Reviews";
import HeirloomCTA from "@/components/home/HeirloomCTA";

export default function Home() {
  return (
    <>
      <Hero />
      <WeaveMarquee />
      <CategoryShowcase />
      <RailSection />
      <FabricExperience />
      <StudioTeaser />
      <ThreadStory />
      <ShadeSelector />
      <Occasions />
      <Reviews />
      <HeirloomCTA />
    </>
  );
}
