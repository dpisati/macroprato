import { dateKey } from "./calendar";
import { useRef, useState } from "react";
import { AccordionRow, Button, Segmented } from "./ui";
import { ArrowRightLeft } from "lucide-react";
import { storageKey, encodeBackup, readBackup } from "./backup";
export function Transfer({ pt, data }: { pt: boolean; data: object }) {
  const guide = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [preview, review] = useState<ReturnType<typeof readBackup>>();
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  const tr = (en: string, br: string) => (pt ? br : en);
  const canShare =
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({
      files: [new File(["{}"], "MealMate.json", { type: "application/json" })],
    });
  async function send(share: boolean) {
    report("");
    try {
      const contents = encodeBackup(data);
      const file = new File(
        [contents],
        "MealMate-" + dateKey(new Date()) + ".json",
        { type: "application/json" },
      );
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError"))
        report(
          tr(
            "Could not share. Try downloading a copy.",
            "Não foi possível compartilhar. Tente baixar uma cópia.",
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
        <Segmented
          fullWidth
          className="segmented-choice transfer-buttons"
          aria-label={tr("Share local data", "Transferir dados")}
        >
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              if (canShare) return void send(true);
              const trigger = guide.current?.querySelector<HTMLButtonElement>(
                '[data-slot="accordion-trigger"]',
              );
              if (trigger?.getAttribute("aria-expanded") === "false")
                trigger.click();
              trigger?.focus();
            }}
          >
            {canShare ? tr("Share", "Enviar") : tr("Guide", "Ajuda")}
          </Button>
          <Button
            className="download-data"
            variant="default"
            type="button"
            onClick={() => send(false)}
          >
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
            {busy ? tr("Reading…", "Lendo…") : tr("Import", "Importar")}
          </Button>
        </Segmented>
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
      <div ref={guide}>
        <AccordionRow
          label={tr("How to transfer safely", "Como transferir com segurança")}
        >
          <small>
            {tr(
              "Save changes first. The unencrypted file may include your health details and photo.",
              "Salve antes. O arquivo sem criptografia pode conter dados de saúde e foto.",
            )}
          </small>
          <ol>
            <li>
              {tr(
                "On this device, share or download a copy and send it privately to your other device.",
                "Neste aparelho, compartilhe ou baixe uma cópia e envie em particular ao outro aparelho.",
              )}
            </li>
            <li>
              {tr(
                "On the other device, open MealMate → Settings → Share local data → Import and select the file.",
                "No outro aparelho, abra MealMate → Configurações → Transferir dados → Importar e escolha o arquivo.",
              )}
            </li>
          </ol>
          <p>
            {tr(
              "Your saved profile, plans, favorites and shopping list stay in this browser. No account or automatic sync. MealMate does not upload this data. External videos connect to YouTube.",
              "Seu perfil, planos, favoritos e compras ficam neste navegador. Sem conta ou sincronização automática. O MealMate não envia esses dados a um servidor. Vídeos externos acessam o YouTube.",
            )}
          </p>
        </AccordionRow>
      </div>
    </div>
  );
}
