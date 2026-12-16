import type { Category } from '@/lib/types'

type CategoryRule = {
  slug: string
  keywords: string[]
}

// Lightweight, local keyword detection. It does not send product text to an AI service.
const CATEGORY_RULES: CategoryRule[] = [
  {
    slug: 'hardware-plumbing',
    keywords: [
      'pipe', 'cpvc', 'upvc', 'pvc', 'elbow', 'tee fitting', 'coupler',
      'valve', 'tap', 'faucet', 'basin', 'toilet', 'sanitary', 'plumbing',
      'water tank', 'washer', 'bolt', 'nut', 'screw', 'hinge', 'lock',
      'fastener', 'clamp', 'connector',
    ],
  },
  {
    slug: 'electrical',
    keywords: [
      'wire', 'cable', 'switch', 'socket', 'mcb', 'rccb', 'db box',
      'circuit breaker', 'conduit', 'led', 'light', 'bulb', 'fan',
      'electrical', 'contactor', 'relay', 'transformer',
    ],
  },
  {
    slug: 'construction-materials',
    keywords: [
      'cement', 'concrete', 'steel bar', 'tmt', 'sand', 'aggregate',
      'brick', 'tile', 'tiles', 'paint', 'primer', 'putty', 'adhesive',
      'waterproofing', 'grout', 'plywood', 'laminate', 'gypsum',
    ],
  },
  {
    slug: 'tools-machinery',
    keywords: [
      'drill machine', 'grinder', 'welding machine', 'cutting machine',
      'power tool', 'hand tool', 'hammer', 'spanner', 'wrench',
      'screwdriver', 'pliers', 'saw', 'compressor', 'pump machine',
      'machinery', 'tool kit',
    ],
  },
  {
    slug: 'industrial-supplies',
    keywords: [
      'bearing', 'motor', 'gearbox', 'hydraulic', 'pneumatic',
      'industrial', 'conveyor', 'coupling', 'lubricant', 'grease',
      'industrial hose', 'gasket', 'seal', 'sensor', 'pallet',
      'maintenance', 'safety equipment',
    ],
  },
]

export function detectProductCategory(
  productText: string,
  categories: Category[]
): Category | null {
  const normalized = productText.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  if (!normalized) return null

  const activeBySlug = new Map(categories.map((category) => [category.slug, category]))
  let best: { category: Category; score: number } | null = null

  for (const rule of CATEGORY_RULES) {
    const category = activeBySlug.get(rule.slug)
    if (!category) continue

    const score = rule.keywords.reduce((total, keyword) => {
      const normalizedKeyword = keyword.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      return total + ((' ' + normalized + ' ').includes(' ' + normalizedKeyword + ' ') ? normalizedKeyword.split(' ').length + 1 : 0)
    }, 0)

    if (score > 0 && (!best || score > best.score)) best = { category, score }
  }

  return best?.category ?? null
}
