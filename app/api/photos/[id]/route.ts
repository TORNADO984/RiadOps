import { identity, OpsError } from "@/lib/access";
import { privatePhoto } from "@/lib/photos";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await identity(request.headers);
    const { id } = await context.params;
    const data = await privatePhoto(user.id, id);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof OpsError)
      return new Response(null, { status: error.status });
    console.error(error);
    return new Response(null, { status: 500 });
  }
}
