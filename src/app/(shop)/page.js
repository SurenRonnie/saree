import Hero from "@/components/home/Hero";
import WeaveMarquee from "@/components/home/WeaveMarquee";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import RailSection from "@/components/home/RailSection";
import FabricExperience from "@/components/home/FabricExperience";
import StudioTeaser from "@/components/home/StudioTeaser";
import ThreadStory from "@/components/home/ThreadStory";
import ShadeSelector from "@/components/home/ShadeSelector";
import Reviews from "@/components/home/Reviews";
import HeirloomCTA from "@/components/home/HeirloomCTA";
import PromoBands from "@/components/home/PromoBands";
import { ColourFabric, CollectionTabs, OccasionGrid, PriceBand, ShopByType, TrustStrip } from "@/components/home/Discover";

export default function Home() {
  return (
    <>
      <Hero />
      <ShopByType />
      <WeaveMarquee />
      <CollectionTabs />
      <CategoryShowcase />
      <OccasionGrid />
      <PriceBand />
      <RailSection />
      <PromoBands />
      <ColourFabric />
      <FabricExperience />
      <StudioTeaser />
      <ThreadStory />
      <ShadeSelector />
      <Reviews />
      <TrustStrip />
      <HeirloomCTA />
    </>
  );
}
