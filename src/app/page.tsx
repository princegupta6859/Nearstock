import { MainLayout } from '@/components/layout/main-layout'
import { Hero } from '@/components/marketing/hero'
import {
  ProblemSolution,
  HowItWorksSection,
  CategoriesSection,
  WhyNearStock,
  SellerAcquisition,
  TrustSection,
  FinalCTA,
} from '@/components/marketing/sections'

export default function HomePage() {
  return (
    <MainLayout>
      <Hero />
      <ProblemSolution />
      <HowItWorksSection />
      <CategoriesSection />
      <WhyNearStock />
      <SellerAcquisition />
      <TrustSection />
      <FinalCTA />
    </MainLayout>
  )
}