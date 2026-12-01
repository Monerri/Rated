import { createPost, listPosts } from "@/lib/postAdmin";

/** Guides written on /admin (see lib/postAdmin.ts). */
export const GET = (request: Request) => listPosts(request, "guides");
export const POST = (request: Request) => createPost(request, "guides");
