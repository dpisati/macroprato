import { Button, HelpNote } from "./ui";
import photos from "./photos.json";
import { InfoButton } from "./ui";
import { translator } from "./i18n";
import { allRecipes as recipes } from "./food";
import { useState, useEffect } from "react";
import { CircleCheck, ExternalLink, Video } from "lucide-react";
import videos from "./recipeVideos.json";

export function recipeVideoId(id: number, pt: boolean) {
  return videos[id]?.[pt ? "pt" : "en"];
}

export function RecipeVideo({
  id,
  pt,
  title,
  inlineSources = true,
}: {
  id: number;
  pt: boolean;
  title: string;
  inlineSources?: boolean;
}) {
  const video = recipeVideoId(id, pt);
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

  return (
    <section className="recipe-video">
      {video && (
        <div className="video-panel">
          <div className="video-heading">
            <Video size={18} aria-hidden />
            <strong>{id === 80 && pt ? "Molho de amendoim" :
              id === 82 && pt ? "Sanduíche de frango" :
              pt ? "Vídeo da receita" : "Recipe video"}</strong>
            <span>{title}</span>
          </div>
          {offline ? (
            <p role="status">
              {pt
                ? "Vídeo indisponível offline. Siga as etapas acima."
                : "Video needs a connection. Follow the written steps above."}
            </p>
          ) : (
            <iframe
              title={title + " · YouTube"}
              key={video}
              src={"https://www.youtube-nocookie.com/embed/" + video + (pt ? "?hl=pt-BR&cc_lang_pref=pt" : "?hl=en&cc_lang_pref=en")}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          )}
          <p className="context-note">
            {pt
              ? "Ingredientes e porções podem variar. Os macros seguem seu plano."
              : "Ingredients and portions may vary. Macros reflect your plan."}
          </p>
        </div>
      )}
      {inlineSources && <RecipeSources id={id} pt={pt} title={title} />}
    </section>
  );
}
export function RecipeSources({
  id,
  pt,
  title,
}: {
  id: number;
  pt: boolean;
  title: string;
}) {
  const video = recipeVideoId(id, pt),
    r = recipes[id],
    t = translator(pt),
    url = "https://www.youtube.com/watch?v=" + video;
  if (r.personal)
    return (
      <div className="source-line">
        {pt ? "Minha refeição" : "My meal"}
        {r.sources?.map((code) => (
          <a
            key={code}
            target="_blank"
            rel="noreferrer"
            href={"https://world.openfoodfacts.org/product/" + code}
          >
            Open Food Facts · {code} (ODbL)
          </a>
        ))}
      </div>
    );
  return (
    <div className="source-line">
      {!r.slug.startsWith("https://www.youtube.com/") && (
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
      <span className="macro-credit">
      <span>{pt ? "Macros estimados" : "Estimated macros"}</span>
      <InfoButton pt={pt} label={pt ? "Créditos" : "Credits"}>
        <HelpNote title={title}>
          {video &&
            (pt
              ? "Use as quantidades da refeição no plano. O vídeo ilustra o preparo e pode usar porções diferentes."
              : "Use the amounts in your meal plan. The video demonstrates the method and may use different portions.")}
        </HelpNote>
        <div>
          {t(
            "Versão adaptada. Tempos com ingredientes pré-cozidos quando indicado. Macros estimados.",
          )}{" "}
          {photos[id].illustration ? (
            pt ? (
              "Imagem ilustrativa gerada por IA para o MealMate."
            ) : (
              "AI-generated illustration for MealMate."
            )
          ) : (
            <>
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
            </>
          )}
        </div>
      </InfoButton>
      </span>
    </div>
  );
}
export function Version({ pt }: { pt: boolean }) {
  const [status, set] = useState("");
  return (
    <div className="version-check" aria-live="polite" aria-atomic="true">
      <Button
        variant="secondary"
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
        {status === (pt ? "Versão atual" : "Up to date") && (
          <CircleCheck size={16} aria-hidden className="checked" />
        )}
        {status || (pt ? "Verificar atualizações" : "Check for updates")}
      </Button>
    </div>
  );
}
