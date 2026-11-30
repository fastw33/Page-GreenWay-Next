import { createNavigation } from "next-intl/navigation";
import { materialRoutePrefix } from "../config/localizedMaterialSlugs";
import { routing } from "./routing";

export const {
  Link,
  redirect,
  usePathname: useIntlPathname,
  useRouter,
  getPathname,
} = createNavigation(routing);

export function usePathname() {
  const pathname = useIntlPathname();

  return pathname.startsWith(`${materialRoutePrefix}/`)
    ? pathname.slice(materialRoutePrefix.length)
    : pathname;
}
