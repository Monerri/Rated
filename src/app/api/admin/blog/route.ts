import { createPost, listPosts } from "@/lib/postAdmin";

/** Blog posts written on /admin (see lib/postAdmin.ts). */
export const GET = (request: Request) => listPosts(request, "blog");
export const POST = (request: Request) => createPost(request, "blog");
