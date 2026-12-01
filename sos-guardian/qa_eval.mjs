export default async function run(page, ui) {
  return await page.evaluate(async () => {
    try {
      const res = await fetch('/js/video_evidence_service.js');
      const code = await res.text();
      eval(code);
      return {
        evalOk: true,
        hasService: typeof window.videoEvidenceService,
        methods: Object.getOwnPropertyNames(Object.getPrototypeOf(window.videoEvidenceService)),
      };
    } catch (e) {
      return { error: e.toString() };
    }
  });
}
