import { deletePost, updatePost } from "@/lib/postAdmin";

type Context = { params: Promise<{ slug: string }> };

/** Saves or deletes a blog post (see lib/postAdmin.ts). */
export const PUT = async (request: Request, { params }: Context) => updatePost(request, "blog", (await params).slug);
export const DELETE = async (request: Request, { params }: Context) => deletePost(request, "blog", (await params).slug);
