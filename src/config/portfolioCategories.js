/** Portfolio filter tabs — order matches public site (all locales). */
export const PORTFOLIO_FILTER_SLUGS = [
  'nail',
  'spa',
  'fitness',
  'billiard',
  'beer',
  'dentistry',
  'gym',
];

/** Vietnamese default labels when admin leaves category empty. */
export const PORTFOLIO_CATEGORY_VI = {
  nail: 'Nail',
  spa: 'Spa',
  fitness: 'Fitness',
  billiard: 'Billiard',
  beer: 'Beer',
  dentistry: 'Nha khoa',
  gym: 'Gym',
  bida: 'Bida',
  hair: 'Hair',
  salon: 'Salon',
  beauty: 'Làm đẹp',
  other: 'Khác',
};

export function getPortfolioFilterCategories() {
  return ['all', ...PORTFOLIO_FILTER_SLUGS];
}
