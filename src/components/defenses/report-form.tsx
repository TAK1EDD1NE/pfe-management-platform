import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function DefenseReportForm({
  defenseId,
  redirectTo,
}: {
  defenseId: string;
  redirectTo: string;
}) {
  return (
    <Card className="gap-0 border-slate-200 shadow-none">
      <CardHeader className="border-b border-slate-100 py-3">
        <CardTitle className="text-sm">Déposer le rapport de soutenance</CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <form
          action={`/api/defenses/${defenseId}/report`}
          method="post"
          encType="multipart/form-data"
          className="space-y-3"
        >
          <input type="hidden" name="redirectTo" value={redirectTo} />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="decision">Décision</Label>
              <select
                id="decision"
                name="decision"
                required
                defaultValue="ADMIS"
                className="h-8 w-full rounded-lg border border-input bg-white px-2 text-sm"
              >
                <option value="ADMIS">Admis</option>
                <option value="ADMIS_RESERVES">Admis avec réserves</option>
                <option value="ADJOURNE">Adjourné</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="grade">Note / 20</Label>
              <Input
                id="grade"
                name="grade"
                type="number"
                min={0}
                max={20}
                step="0.25"
                required
                defaultValue="12"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="observations">Observations du jury</Label>
            <Textarea
              id="observations"
              name="observations"
              rows={3}
              placeholder="Points forts, réserves, recommandations…"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="report-file">Rapport (PDF)</Label>
            <input
              id="report-file"
              type="file"
              name="file"
              accept="application/pdf,.pdf"
              required
              className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-[11px] file:font-medium"
            />
          </div>

          <Button type="submit" className="w-full bg-blue-800 hover:bg-blue-900">
            Déposer le rapport
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
