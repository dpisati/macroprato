import * as Dialog from "@radix-ui/react-dialog";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { storageKey } from "./backup";
import { Button, DialogActions, Modal } from "./ui";

function clearView() {
  for (const key of Object.keys(sessionStorage)) {
    if (
      key.startsWith("plateplan.ui.") ||
      key === "plateplan.navigation" ||
      key === "plateplan.view"
    )
      sessionStorage.removeItem(key);
  }
}

// Other tabs must discard the old in-memory plan before it can be saved again.
export function resetOtherTab(event: StorageEvent) {
  if (event.key !== storageKey || event.newValue !== null) return;
  try {
    clearView();
  } finally {
    location.reload();
  }
}

export function ResetData({ pt }: { pt: boolean }) {
  const [error, setError] = useState(false);
  const title = pt ? "Apagar todos os dados" : "Delete all data";
  function erase() {
    try {
      clearView();
      for (const key of Object.keys(localStorage)) {
        if (
          key.startsWith("mealmate.sent.") ||
          key === "mealmate.language" ||
          key === "mealmate.landing.theme"
        )
          localStorage.removeItem(key);
      }
      localStorage.removeItem(storageKey);
    } catch {
      setError(true);
      return;
    }
    location.reload();
  }
  return (
    <section className="reset-data">
      <Dialog.Root onOpenChange={() => setError(false)}>
        <Dialog.Trigger asChild>
          <Button type="button" variant="destructive">
            <Trash2 aria-hidden size={16} />
            {title}
          </Button>
        </Dialog.Trigger>
        <Modal
          overlayClassName="overlay erase-overlay"
          className="dialog erase-dialog"
          role="alertdialog"
          aria-describedby="erase-details"
        >
          <div className="spread">
            <Dialog.Title>{title}?</Dialog.Title>
          </div>
          <div data-ui="modal-scroll">
            <p id="erase-details">
              {pt
                ? "Você vai apagar o perfil, as preferências, os planos, as receitas pessoais, os favoritos, as listas e os lembretes do MealMate neste navegador. Essa ação não pode ser desfeita. O aplicativo voltará à configuração inicial."
                : "This permanently deletes your MealMate profile, preferences, plans, personal recipes, favourites, lists and reminders from this browser. You can’t undo this. MealMate will reopen at first-time setup."}
            </p>
            {error && (
              <p role="alert">
                {pt
                  ? "Não foi possível concluir a exclusão. Verifique o acesso ao armazenamento."
                  : "Couldn’t finish deleting data. Check browser storage access."}
              </p>
            )}
          </div>
          <DialogActions>
            <Dialog.Close asChild>
              <Button type="button" variant="secondary">
                {pt ? "Cancelar" : "Cancel"}
              </Button>
            </Dialog.Close>
            <Button type="button" variant="destructive" onClick={erase}>
              {pt ? "Apagar tudo" : "Delete all"}
            </Button>
          </DialogActions>
        </Modal>
      </Dialog.Root>
    </section>
  );
}
