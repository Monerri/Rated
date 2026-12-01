import { deletePost, updatePost } from "@/lib/postAdmin";

type Context = { params: Promise<{ slug: string }> };

/** Saves or deletes a guide (see lib/postAdmin.ts). */
export const PUT = async (request: Request, { params }: Context) => updatePost(request, "guides", (await params).slug);
export const DELETE = async (request: Request, { params }: Context) => deletePost(request, "guides", (await params).slug);
