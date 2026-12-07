/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@cybershield/shared"],
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    const apiUrl =
      process.env.API_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:4000";
    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl.replace(/\/$/, "")}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
