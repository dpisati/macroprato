import { useState, useRef, useEffect } from "react";
import { ScanBarcode, LoaderCircle } from "lucide-react";
import { Button, InfoButton, Input, StableLabel } from "./ui";
import type { Product } from "./custom";
import { catalogProduct } from "./productCatalog";
import { validCode } from "./barcode";
import "./product-lookup.css";
export function ProductLookup({
  camera,
  open,
  pt,
  saved,
  onProduct,
}: {
  camera: boolean;
  open: (active: boolean) => void;
  pt: boolean;
  saved: Map<string, Product>;
  onProduct: (p: Partial<Product>) => void;
}) {
  const [code, write] = useState("");
  const [message, notify] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, wait] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const pending = useRef<AbortController | null>(null);
  const t = (en: string, br: string) => (pt ? br : en);
  const manual = t(
    "Enter the product details below.",
    "Preencha os dados do produto abaixo.",
  );
  useEffect(() => () => pending.current?.abort(), []);
  async function lookup(value: string) {
    if (busy) return;
    const digits = value.replace(/[\s-]/g, "");
    if (!validCode(digits)) {
      notify(t("Check the barcode digits.", "Confira os números do código."));
      return;
    }
    open(false);
    onProduct({});
    write(digits);
    notify("");
    wait(true);
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    try {
      const personal = saved.get(digits.padStart(14, "0"));
      const local = personal ?? (await catalogProduct(digits));
      if (controller.signal.aborted) return;
      if (local) {
        onProduct(local);
        notify(
          personal
            ? t(
                "Saved product · Check the label.",
                "Produto salvo · Confira o rótulo.",
              )
            : t(
                "On-device catalog · Check the label.",
                "Catálogo local · Confira o rótulo.",
              ),
        );
        return;
      }
      const res = await fetch("/api/product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: digits }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (controller.signal.aborted) return;
      if (!res.ok || !data) {
        onProduct({ code: digits });
        notify(
          (res.status === 404
            ? t("Product not found.", "Produto não encontrado.")
            : t("Lookup unavailable.", "Consulta indisponível.")) +
            " " +
            manual,
        );
        return;
      }
      const { liquid, ...item } = data;
      onProduct(item);
      notify(
        liquid
          ? t(
              "This label uses mL. Check values per gram before entering them.",
              "Rótulo em mL. Confira os valores em gramas antes de preencher.",
            )
          : t(
              "Check the label and fill any missing values.",
              "Confira o rótulo e complete os dados que faltarem.",
            ),
      );
    } catch {
      if (!controller.signal.aborted) {
        onProduct({ code: digits });
        notify(t("No connection.", "Sem conexão.") + " " + manual);
      }
    } finally {
      if (!controller.signal.aborted) wait(false);
    }
  }
  useEffect(() => {
    if (!camera) {
      setReady(false);
      return;
    }
    let active = true,
      stream: MediaStream | undefined,
      interval: number | undefined;
    const stop = () => {
      active = false;
      window.clearInterval(interval);
      stream?.getTracks().forEach((track) => track.stop());
    };
    const close = () => {
      stop();
      open(false);
    };
    const hide = () => {
      if (document.hidden) close();
    };
    document.addEventListener("visibilitychange", hide);
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
          },
          audio: false,
        });
        if (!active || !video.current) {
          stop();
          return;
        }
        const player = video.current;
        player.srcObject = stream;
        await player.play();
        const { BrowserMultiFormatOneDReader, BarcodeFormat } =
          await import("@zxing/browser");
        if (!active) return;
        const reader = new BrowserMultiFormatOneDReader();
        setReady(true);
        interval = window.setInterval(() => {
          if (!active || player.readyState < 2) return;
          try {
            const result = reader.decode(player);
            if (
              ![
                BarcodeFormat.EAN_8,
                BarcodeFormat.EAN_13,
                BarcodeFormat.UPC_A,
                BarcodeFormat.ITF,
              ].includes(result.getBarcodeFormat())
            )
              return;
            const value = result.getText();
            if (validCode(value)) {
              close();
              void lookup(value);
            }
          } catch {
            /* No readable code in this frame. */
          }
        }, 260);
      } catch {
        if (active) {
          close();
          notify(
            t(
              "Camera unavailable. Type the barcode instead.",
              "Câmera indisponível. Digite o código de barras.",
            ),
          );
        }
      }
    }
    void start();
    return () => {
      stop();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [camera]);
  const cameraLabels = [
    t("Scan", "Escanear"),
    t("Stop camera", "Parar câmera"),
  ];
  return (
    <div className="product-lookup">
      {camera && (
        <div className="barcode-preview">
          <video ref={video} playsInline muted autoPlay />
          <div role="status">
            {ready
              ? t(
                  "Align the barcode inside the frame",
                  "Enquadre o código de barras",
                )
              : t("Opening camera…", "Abrindo câmera…")}
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 300 104"
            preserveAspectRatio="none"
            fill="none"
            strokeLinecap="round"
          >
            <path
              stroke="white"
              strokeWidth="4"
              d="M4 28V4H30 M270 4H296V28 M296 76V100H270 M30 100H4V76"
            />
            <path
              className="barcode-line"
              stroke="#73ffcf"
              strokeWidth="3"
              d="M12 52H288"
            />
          </svg>
        </div>
      )}
      <div className="barcode-hint">
        <span>
          {t("Scan or type the barcode.", "Escaneie ou digite o código.")}
        </span>
        <InfoButton
          pt={pt}
          label={t("Barcode privacy", "Privacidade da leitura")}
        >
          <p>
            {t(
              "Only unknown codes go to Open Food Facts via MealMate. Images stay on your device.",
              "Só códigos desconhecidos seguem para o Open Food Facts pelo MealMate. As imagens ficam no aparelho.",
            )}
          </p>
        </InfoButton>
      </div>
      <div className="lookup-row">
        <Input
          inputMode="numeric"
          autoComplete="off"
          maxLength={20}
          disabled={busy}
          value={code}
          onChange={(e) => {
            if (message) onProduct({});
            write(e.target.value);
            notify("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void lookup(code);
            }
          }}
          aria-label={t("Barcode", "Código de barras")}
          placeholder={t("Barcode", "Código de barras")}
        />
        <Button
          type="button"
          disabled={!code || busy || camera}
          onClick={() => void lookup(code)}
        >
          {busy && (
            <LoaderCircle size={14} aria-hidden className="lookup-spinner" />
          )}
          {t("Look up", "Buscar")}
        </Button>
        <Button
          type="button"
          variant="secondary"
          aria-pressed={camera}
          disabled={busy}
          onClick={() => {
            notify("");
            open(!camera);
          }}
        >
          <ScanBarcode size={17} />
          <StableLabel
            labels={cameraLabels}
            value={cameraLabels[Number(camera)]}
          />
        </Button>
      </div>

      <small role="status">
        {busy ? t("Looking up product…", "Buscando produto…") : message}
      </small>
      <small>
        <a
          href="https://world.openfoodfacts.org/"
          target="_blank"
          rel="noreferrer"
        >
          Open Food Facts
        </a>{" "}
        ·{" "}
        <a
          href="https://opendatacommons.org/licenses/odbl/1-0/"
          target="_blank"
          rel="noreferrer"
        >
          ODbL
        </a>
      </small>
    </div>
  );
}
