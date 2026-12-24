import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { DomainError } from "@/lib/domain/subjects";
import { uploadDefenseReport } from "@/lib/services/defenses";
import { reportSchema } from "@/lib/validation/defenses";
import { firstZodError } from "@/lib/validation/subject";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SAFE_REDIRECT = /^\/(admin|enseignant)(\/|$)/;

function back(request: NextRequest, path: string, params: Record<string, string>) {
  const url = new URL(path, request.url);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return NextResponse.redirect(url, 303);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await currentUser();
  if (!actor) return NextResponse.redirect(new URL("/connexion", request.url), 303);

  const { id } = await params;
  const form = await request.formData();
  const rawRedirect = String(form.get("redirectTo") ?? "");
  const redirectTo = SAFE_REDIRECT.test(rawRedirect)
    ? rawRedirect
    : `/admin/soutenances/${id}`;

  const parsed = reportSchema.safeParse({
    decision: form.get("decision"),
    grade: form.get("grade"),
    observations: form.get("observations") ?? "",
  });
  if (!parsed.success) {
    return back(request, redirectTo, { error: firstZodError(parsed.error) });
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return back(request, redirectTo, { error: "Aucun fichier sélectionné." });
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    await uploadDefenseReport(await getDb(), actor, {
      defenseId: id,
      decision: parsed.data.decision,
      grade: parsed.data.grade,
      observations: parsed.data.observations || undefined,
      filename: file.name || "rapport-soutenance.pdf",
      mimeType: file.type,
      bytes,
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return back(request, redirectTo, { error: error.message });
    }
    throw error;
  }

  return back(request, redirectTo, { ok: "report" });
}
