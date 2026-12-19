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
import { ColourFabric, CollectionTabs, OccasionGrid, PriceBand, TrustStrip } from "@/components/home/Discover";
import CategoryTiles from "@/components/home/CategoryTiles";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata() {
  const { seo } = await getSettings();
  return pageMeta({ title: { absolute: seo.title }, description: seo.description, path: "/", image: seo.ogImage });
}

export default function Home() {
  return (
    <>
      <Hero />
      <CategoryTiles />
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
