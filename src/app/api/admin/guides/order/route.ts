import { saveGuideOrder } from "@/lib/postAdmin";

/** Saves the order of the guides on the Guides and home pages. */
export const PUT = (request: Request) => saveGuideOrder(request);
