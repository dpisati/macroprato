import { useState } from "react";
import { Play, ExternalLink } from "lucide-react";
import videos from "./videos.json";

export function RecipeVideo({
  id,
  pt,
  title,
}: {
  id: number;
  pt: boolean;
  title: string;
}) {
  const [open, show] = useState(false);
  const video = videos[id];
  const [offline, setOffline] = useState(false);
  if (!video) return null;
  return (
    <section className="recipe-video">
      <div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOffline(!navigator.onLine);
            show(!open);
          }}
        >
          <Play size={15} />
          {open
            ? pt
              ? "Fechar vídeo"
              : "Close video"
            : pt
              ? "Ver preparo"
              : "Watch method"}
        </button>
        <a
          href={"https://www.youtube.com/watch?v=" + video}
          target="_blank"
          rel="noopener noreferrer"
        >
          YouTube <ExternalLink size={14} />
        </a>
      </div>
      {open && (
        <>
          {offline ? (
            <p role="status">
              {pt
                ? "Vídeo indisponível offline. Siga as etapas acima."
                : "Video needs a connection. Follow the written steps above."}
            </p>
          ) : (
            <iframe
              title={title + " · YouTube"}
              src={"https://www.youtube-nocookie.com/embed/" + video}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          )}
          <small>
            {pt
              ? "Versão de referência. Ingredientes e porções podem variar."
              : "Reference version. Ingredients and portions may differ."}
          </small>
        </>
      )}
    </section>
  );
}
export function Version({ pt }: { pt: boolean }) {
  const [status, set] = useState("");
  return (
    <div className="version-check">
      <small>MealMate · 1.1.0</small>
      <button
        type="button"
        onClick={async () => {
          try {
            if (!navigator.onLine) throw Error();
            const reg = await navigator.serviceWorker.getRegistration();
            if (!reg) throw Error();
            set(pt ? "Verificando…" : "Checking…");
            await reg.update();
            const worker = reg.installing ?? reg.waiting;
            if (!worker) {
              set(pt ? "Versão atual" : "Up to date");
              return;
            }
            function check() {
              if (worker?.state === "activated") window.location.reload();
              else if (worker?.state === "redundant")
                set(pt ? "Tente novamente" : "Try again");
            }
            worker.addEventListener("statechange", check);
            check();
          } catch {
            set(pt ? "Verifique sua conexão" : "Check your connection");
          }
        }}
      >
        {pt ? "Verificar atualizações" : "Check for updates"}
      </button>
      <span role="status">{status}</span>
    </div>
  );
}
