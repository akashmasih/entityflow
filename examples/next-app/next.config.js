/** @type {import('next').NextConfig} */
const nextConfig = {
  // Transpile the local entityflow package (source or dist)
  transpilePackages: ['entityflow'],
};

module.exports = nextConfig;
