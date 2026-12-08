import { redirect } from "next/navigation";

type HomeProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const qs = new URLSearchParams();

  for (const key of ["to", "adr", "s"] as const) {
    const val = params[key];
    const str = Array.isArray(val) ? val[0] : val;
    if (str && str.trim()) {
      qs.set(key, str.trim());
    }
  }

  const query = qs.toString();
  redirect(query ? `/u/demo?${query}` : "/u/demo");
}
