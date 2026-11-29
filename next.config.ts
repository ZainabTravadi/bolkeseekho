import type { NextConfig } from "next";

const nextConfig: NextConfig = { output: "standalone", async headers() { return [{source:"/:path*",headers:[{key:"X-Content-Type-Options",value:"nosniff"},{key:"Referrer-Policy",value:"no-referrer"},{key:"X-Frame-Options",value:"DENY"},{key:"Permissions-Policy",value:"microphone=(self), camera=(), geolocation=()"}]}, ...["/student","/teacher"].map(source=>({source,headers:[{key:"X-Frame-Options",value:"SAMEORIGIN"}]}))]; } };

export default nextConfig;
