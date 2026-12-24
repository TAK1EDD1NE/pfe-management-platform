import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import type { DocumentKind } from "@/lib/db/schema";
import { DomainError } from "@/lib/domain/subjects";
import { uploadDocument } from "@/lib/services/documents";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SAFE_REDIRECT = /^\/(etudiant|enseignant|admin)(\/|$)/;

function back(request: NextRequest, path: string, params: Record<string, string>) {
  const url = new URL(path, request.url);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return NextResponse.redirect(url, 303);
}

export async function POST(request: NextRequest) {
  const actor = await currentUser();
  if (!actor) return NextResponse.redirect(new URL("/connexion", request.url), 303);

  const form = await request.formData();
  const rawRedirect = String(form.get("redirectTo") ?? "");
  const redirectTo = SAFE_REDIRECT.test(rawRedirect) ? rawRedirect : "/";
  const kind = String(form.get("kind") ?? "") as DocumentKind;
  const assignmentId = String(form.get("assignmentId") ?? "");
  const file = form.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return back(request, redirectTo, { error: "Aucun fichier sélectionné." });
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    await uploadDocument(await getDb(), actor, {
      assignmentId,
      kind,
      filename: file.name || "document.pdf",
      mimeType: file.type,
      bytes,
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return back(request, redirectTo, { error: error.message });
    }
    throw error;
  }

  return back(request, redirectTo, { ok: "document" });
}
