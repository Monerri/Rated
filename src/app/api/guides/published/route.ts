import { published } from "@/lib/postAdmin";

/** Published guides written on /admin, for the build. Public: only live guides. */
export const GET = () => published("guides");
