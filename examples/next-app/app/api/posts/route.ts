import { NextRequest, NextResponse } from "next/server";
import { getPosts, addPost, paginate } from "./store";

const LIMIT = 5;

/** GET /api/posts — list posts with optional ?page= & ?limit= */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(20, Math.max(1, Number(searchParams.get("limit")) || LIMIT));

  const all = getPosts();
  const result = paginate(all, page, limit);
  return NextResponse.json(result);
}

/** POST /api/posts — create a post */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const title = String(body?.title ?? "").trim();
  const postBody = String(body?.body ?? "").trim();
  if (!title) {
    return NextResponse.json(
      { error: "title is required" },
      { status: 400 }
    );
  }
  const post = addPost({ title, body: postBody });
  return NextResponse.json(post);
}
