import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/guards";
import { loginErrorMessage } from "@/lib/estin/identity/web/login-errors";
import { fr } from "@/lib/i18n/fr";
import { HOME_BY_ROLE } from "@/lib/navigation";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string; retour?: string }>;
}) {
  const user = await currentUser();
  if (user) redirect(HOME_BY_ROLE[user.role]);
  const { erreur, retour } = await searchParams;
  const message = loginErrorMessage(erreur);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="hidden flex-col justify-between bg-blue-900 p-10 text-white lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-md bg-white text-xs font-bold text-blue-900">
              PFE
            </span>
            <div>
              <p className="text-base font-semibold">{fr.appName}</p>
              <p className="text-xs text-blue-200">{fr.establishment}</p>
            </div>
          </div>

          <h1 className="mt-16 max-w-md text-3xl leading-tight font-semibold tracking-tight">
            {fr.appTagline}
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-blue-100">
            De la proposition des sujets à l&apos;archivage du rapport de
            soutenance, un seul dossier numérique par projet.
          </p>

          <dl className="mt-10 max-w-md space-y-4">
            {(["ADMIN", "TEACHER", "STUDENT"] as const).map((role) => (
              <div key={role} className="flex gap-3">
                <dt className="w-32 shrink-0 text-xs font-semibold tracking-wide text-blue-200 uppercase">
                  {fr.roles[role]}
                </dt>
                <dd className="text-sm text-blue-50">{fr.roleDescriptions[role]}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="text-xs text-blue-300">
          ESTIN — Année universitaire 2026-2027 · Connexion via le socle
          d&apos;identité ESTIN (Keycloak)
        </p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <p className="text-lg font-semibold text-slate-900">{fr.appName}</p>
            <p className="text-xs text-slate-500">{fr.appTagline}</p>
          </div>

          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Connexion
          </h2>
          <p className="mt-1 mb-6 text-[13px] text-slate-500">
            Utilisez votre adresse institutionnelle @estin.dz. Le mot de passe
            est saisi chez le serveur d&apos;identité ESTIN (Keycloak).
          </p>

          {message ? (
            <div
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800"
            >
              {message}
            </div>
          ) : null}

          <form method="post" action="/connexion/demarrer" className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-[13px] font-medium text-slate-700"
              >
                Adresse électronique institutionnelle
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="ens-0010@estin.dz"
                required
                className="h-9 w-full rounded-lg border border-input bg-white px-2.5 text-[13px]"
              />
            </div>

            {retour ? <input type="hidden" name="retour" value={retour} /> : null}

            <button
              type="submit"
              className="h-9 w-full rounded-lg bg-blue-800 text-[13px] font-medium text-white hover:bg-blue-900"
            >
              Continuer vers la connexion ESTIN
            </button>
          </form>

          <div className="mt-8 rounded-md border border-dashed border-slate-300 bg-white p-3">
            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Comptes de démonstration (realm estin)
            </p>
            <ul className="mt-2 space-y-1 text-[12px] text-slate-600">
              <li>
                <span className="font-medium">Administration</span> ·
                adm-0001@estin.dz / estin-dev
              </li>
              <li>
                <span className="font-medium">Enseignant</span> ·
                ens-0010@estin.dz / estin-dev
              </li>
              <li>
                <span className="font-medium">Étudiant</span> ·
                etu-0083@estin.dz / estin-dev
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
