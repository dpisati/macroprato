import { dateKey } from "./calendar";
import { useRef, useState } from "react";
import { Button } from "./ui";
import { ArrowRightLeft, Download, Upload } from "lucide-react";
import { storageKey, encodeBackup, readBackup } from "./backup";
export function Transfer({ pt, data }: { pt: boolean; data: object }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, review] = useState<ReturnType<typeof readBackup>>();
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  const tr = (en: string, br: string) => (pt ? br : en);
  function download() {
    report("");
    try {
      const contents = encodeBackup(data);
      const file = new File(
        [contents],
        "MealMate-" + dateKey(new Date()) + ".json",
        { type: "application/json" },
      );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      report(
        tr(
          "Could not export this backup. Check your saved data and try again.",
          "Não foi possível exportar a cópia. Confira os dados salvos e tente de novo.",
        ),
      );
    }
  }
  async function receive(file: File) {
    review(undefined);
    report("");
    wait(true);
    try {
      if (file.size > 16 * 1024 * 1024) throw Error();
      review(readBackup(await file.text()));
    } catch {
      report(
        tr(
          "Choose a valid MealMate backup. Nothing changed.",
          "Escolha um arquivo válido do MealMate. Nada mudou.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  function restore() {
    if (!preview) return;
    try {
      localStorage.setItem(storageKey, preview.raw);
    } catch {
      report(
        tr(
          "Storage unavailable or full. Nothing changed.",
          "Armazenamento cheio ou indisponível. Nada mudou.",
        ),
      );
      return;
    }
    try {
      for (const k of Object.keys(sessionStorage))
        if (
          k.startsWith("plateplan.ui.") ||
          k === "plateplan.navigation" ||
          k === "plateplan.view"
        )
          sessionStorage.removeItem(k);
    } catch {}
    location.reload();
  }
  return (
    <div className="transfer">
      <div className="option-line transfer-row">
        <h3>
          <ArrowRightLeft size={19} aria-hidden />
          {tr("Share local data", "Transferir dados")}
        </h3>
        <div className="transfer-buttons">
          <Button
            type="button"
            variant="secondary"
            className="download-data"
            onClick={download}
          >
            <Download size={16} aria-hidden />
            {tr("Export", "Exportar")}
          </Button>
          <Button
            variant="secondary"
            type="button"
            className="import-data"
            aria-busy={busy}
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            <Upload size={16} aria-hidden />
            {busy ? tr("Reading…", "Lendo…") : tr("Import", "Importar")}
          </Button>
        </div>
      </div>
      <input
        hidden
        type="file"
        ref={input}
        accept=".json,application/json"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) receive(file);
        }}
      />
      {preview && (
        <div className="transfer-preview" role="status">
          <b>
            {preview.days} {tr("saved days", "dias salvos")} ·{" "}
            {preview.favorites} {tr("favorites", "favoritos")}
            {preview.custom > 0 &&
              " · " +
                preview.custom +
                tr(" custom meals", " refeições próprias")}
          </b>
          <p>
            {tr(
              "Replace all MealMate data in this browser, including unsaved changes? Export the current data first to keep it.",
              "Substituir todos os dados do MealMate neste navegador, inclusive alterações não salvas? Exporte uma cópia antes para guardá-los.",
            )}
          </p>
          <div className="transfer-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => review(undefined)}
            >
              {tr("Cancel", "Cancelar")}
            </Button>
            <Button type="button" variant="destructive" onClick={restore}>
              {tr("Replace data", "Substituir dados")}
            </Button>
          </div>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <section className="transfer-guide">
        <h4>{tr("How to transfer safely", "Como transferir com segurança")}</h4>
        <ol>
          <li>
            {tr(
              "Save your changes, then export the file. It may contain health data and a photo. Send it privately to your other device.",
              "Salve as alterações e exporte o arquivo. Ele pode conter dados de saúde e foto. Envie em particular ao outro aparelho.",
            )}
          </li>
          <li>
            {tr(
              "On the other device, open MealMate → Settings → Import. Choose the file and review it before replacing your data.",
              "No outro aparelho, abra o MealMate → Configurações → Importar. Escolha o arquivo e confira os dados antes de substituir.",
            )}
          </li>
        </ol>
        <small>
          {tr(
            "Your plan stays in this browser. No account or automatic sync. The file is unencrypted.",
            "Seu plano fica neste navegador. Sem conta ou sincronização automática. O arquivo não é criptografado.",
          )}
        </small>
      </section>
    </div>
  );
}
