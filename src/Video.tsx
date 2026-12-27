import { HelpNote } from "./ui";
import photos from "./photos.json";
import { InfoButton } from "./ui";
import { translator } from "./i18n";
import { recipes } from "./food";
import { useState, useEffect } from "react";
import { ExternalLink } from "lucide-react";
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
  const video = videos[id],
    r = recipes[id],
    t = translator(pt),
    url = "https://www.youtube.com/watch?v=" + video;
  const [offline, setOffline] = useState(
    () => typeof navigator !== "undefined" && !navigator.onLine,
  );
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  const [loaded, load] = useState<string>();

  return (
    <section className="recipe-video">
      <p className="context-note">
        {pt
          ? "Confira rótulos e contato cruzado. Os filtros não verificam alergias."
          : "Check labels and cross-contact. Filters do not screen for allergies."}
      </p>
      {!video ? null : offline ? (
        <p role="status">
          {pt
            ? "Vídeo indisponível offline. Siga as etapas acima."
            : "Video needs a connection. Follow the written steps above."}
        </p>
      ) : loaded !== video ? (
        <div className="video-consent">
          <p className="context-note">
            {pt
              ? "Ao carregar o vídeo, o YouTube recebe seu IP e dados do navegador."
              : "Loading the video shares your IP address and browser details with YouTube."}
          </p>
          <button type="button" data-primary onClick={() => load(video)}>
            {pt ? "Carregar vídeo do YouTube" : "Load YouTube video"}
          </button>
        </div>
      ) : (
        <iframe
          loading="lazy"
          title={title + " · YouTube"}
          src={"https://www.youtube-nocookie.com/embed/" + video}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      )}
      <div className="source-line">
        {r.slug !== url && (
          <a
            target="_blank"
            rel="noreferrer"
            href={
              r.slug.startsWith("https:")
                ? r.slug
                : "https://www.receiteria.com.br/receita/" + r.slug + "/"
            }
          >
            {pt ? "Fonte" : "Source"}
            <ExternalLink size={12} />
          </a>
        )}
        {video && (
          <a href={url} target="_blank" rel="noopener noreferrer">
            YouTube <ExternalLink size={12} />
          </a>
        )}
        <span>{pt ? "Macros estimados" : "Estimated macros"}</span>
        <InfoButton pt={pt} label={pt ? "Créditos" : "Credits"}>
          <HelpNote title={title}>
            {pt
              ? "Use as quantidades da refeição no plano. O vídeo ilustra o preparo e pode usar porções diferentes."
              : "Use the amounts in your meal plan. The video demonstrates the method and may use different portions."}
          </HelpNote>
          <div>
            {t(
              "Versão adaptada. Tempos com ingredientes pré-cozidos quando indicado. Macros estimados.",
            )}{" "}
            {pt
              ? "Foto ilustrativa recortada em WebP por MealMate. Ingredientes e apresentação podem variar. "
              : "Reference photo cropped to WebP by MealMate. Ingredients and presentation may vary. "}
            {id === 114 &&
              (pt
                ? "A foto mostra uma torta de bife e queijo. A receita usa carne moída. "
                : "Photo shows a steak and cheese pie. This recipe uses mince. ")}
            <a href={photos[id].source} target="_blank" rel="noreferrer">
              {photos[id].credit}
            </a>{" "}
            ·{" "}
            <a href={photos[id].link} target="_blank" rel="noreferrer">
              {photos[id].license}
            </a>
          </div>
        </InfoButton>
      </div>
    </section>
  );
}
export function Version({ pt }: { pt: boolean }) {
  const [status, set] = useState("");
  return (
    <div className="version-check" aria-live="polite" aria-atomic="true">
      <button
        type="button"
        disabled={status === (pt ? "Verificando…" : "Checking…")}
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
        {status || (pt ? "Verificar atualizações" : "Check for updates")}
      </button>
    </div>
  );
}
