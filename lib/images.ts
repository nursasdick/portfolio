// Images that gain nothing from Vercel's Image Optimization (it can't shrink
// vectors, it would break animations, and data: URLs are already inline).
// Served as-is, so they never count toward the monthly transformations limit.
export const skipOptimization = (src: string | null | undefined) =>
  !!src && (src.startsWith("data:") || /\.(svg|gif)(?:[?#]|$)/i.test(src));
