/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 🖼️ link preview cards read the app's font files at request time: ship them with those routes
  outputFileTracingIncludes: {
    '/opengraph-image': ['./assets/fonts/**'],
    '/b/[token]/opengraph-image': ['./assets/fonts/**'],
    '/p/[token]/opengraph-image': ['./assets/fonts/**'],
    '/i/[code]/opengraph-image': ['./assets/fonts/**'],
    '/pay/[member]/opengraph-image': ['./assets/fonts/**'],
  },
}

module.exports = nextConfig
