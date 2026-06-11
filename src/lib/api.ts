import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { auth } from "@/auth";

export type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role: "ADMIN" | "EMPLOYEE";
};

/** Returns the authenticated user or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user) return null;
  return session.user as SessionUser;
}

/** Throws an ApiError(401) if not authenticated. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, "غير مصرّح");
  return user;
}

/** Throws an ApiError(403) if not an admin. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new ApiError(403, "هذه العملية تتطلب صلاحية المدير");
  return user;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Wraps an API route handler with consistent error handling. */
export function handle(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  return fn().catch((error) => {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof ZodError) {
      const first = error.issues[0]?.message;
      return NextResponse.json(
        { error: first ?? "بيانات غير صحيحة", details: error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    // Prisma unique constraint
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "يوجد سجل بهذه البيانات مسبقاً" },
        { status: 409 }
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "حدث خطأ ما" },
      { status: 500 }
    );
  });
}

export function json<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}
