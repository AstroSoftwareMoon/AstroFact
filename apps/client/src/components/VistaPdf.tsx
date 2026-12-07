import { useEffect, useRef, useState } from "react";

/** Vista previa fiel: dibuja la primera página del PDF real con pdf.js (cargado bajo demanda). */
export default function VistaPdf({ generar, deps }: { generar: () => Promise<Uint8Array>; deps: unknown[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [estado, setEstado] = useState<"cargando" | "ok" | "error">("cargando");
  useEffect(() => {
    let cancelado = false;
    const t = window.setTimeout(async () => {
      try {
        const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const bytes = await generar();
        if (cancelado) return;
        const doc = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
        const pag = await doc.getPage(1);
        const escala = 2;   // nítido en pantallas de alta densidad
        const vp = pag.getViewport({ scale: escala });
        const cv = ref.current; if (!cv || cancelado) return;
        cv.width = vp.width; cv.height = vp.height;
        await pag.render({ canvasContext: cv.getContext("2d")!, viewport: vp }).promise;
        await doc.destroy();
        if (!cancelado) setEstado("ok");
      } catch { if (!cancelado) setEstado("error"); }
    }, 180);
    return () => { cancelado = true; window.clearTimeout(t); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return (
    <div className="relative w-full max-w-[560px] mx-auto">
      <canvas ref={ref} className={`w-full h-auto rounded-xl shadow-2xl bg-white transition-opacity ${estado === "ok" ? "opacity-100" : "opacity-40"}`} style={{ aspectRatio: "210 / 297" }} data-testid="vista-pdf" aria-label="Vista previa de la factura en PDF" />
      {estado === "error" && <p className="absolute inset-0 flex items-center justify-center text-sm text-bad">No se pudo generar la vista previa</p>}
    </div>
  );
}
