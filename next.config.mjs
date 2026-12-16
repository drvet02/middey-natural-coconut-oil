/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow phone/tablet testing from the current LAN address during next dev.
  // Update this hostname if the computer gets a different local IP address.
  allowedDevOrigins: ['192.168.1.83'],
};

export default nextConfig;
