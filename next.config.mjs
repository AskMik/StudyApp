const nextConfig = {
  // These are Supabase's public client values, never server secrets.
  // Next.js normally requires NEXT_PUBLIC_ for client code; this mapping keeps
  // the user's preferred unprefixed environment variable names.
  env: {
    SUPABASE_URL: process.env.SUPABASE_URL ?? '',
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY ?? '',
  },
};

export default nextConfig;
