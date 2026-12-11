import { NextResponse, type NextRequest } from "next/server";
import { AuthError, requireRole } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { DomainError } from "@/lib/domain/subjects";
import { getDocumentForDownload } from "@/lib/services/documents";
import { getStorage } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  let user;
  try {
    user = await requireRole("ADMIN", "TEACHER", "STUDENT");
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.code === "FORBIDDEN" ? "Accès refusé" : "Non authentifié" },
        { status: error.code === "FORBIDDEN" ? 403 : 401 },
      );
    }
    throw error;
  }

  const { id } = await params;

  try {
    const { document } = await getDocumentForDownload(await getDb(), user, id);
    const bytes = await getStorage().get(document.storageKey);
    if (!bytes) {
      return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
    }

    const asciiName = document.filename.replace(/[^\x20-\x7E]/g, "_");
    return new NextResponse(bytes.buffer as ArrayBuffer, {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(document.filename)}`,
        "content-length": String(bytes.byteLength),
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.code === "FORBIDDEN" ? 403 : 404 },
      );
    }
    throw error;
  }
}
