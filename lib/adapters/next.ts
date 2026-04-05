import { cookies } from "next/headers";
import type { CookieAdapter, CookieOptions } from "whop-kit/auth";

export function nextCookieAdapter(): CookieAdapter {
  return {
    async get(name: string) {
      return (await cookies()).get(name)?.value;
    },
    async set(name: string, value: string, options: CookieOptions) {
      (await cookies()).set(name, value, options);
    },
    async delete(name: string) {
      (await cookies()).set(name, "", { maxAge: 0, path: "/" } as CookieOptions);
    },
  };
}
