# Review-Notizen (MVP)

## Architektur
- Zentraler `AutopilotService` orchestriert Analyse + Draft/Commit Flow.
- Schnittstellen: Telegram + Web API teilen dieselbe Business-Logik.
- Notion-Adapter kapselt DB-Erstellung inkl. Parent-Fallback.

## Risiken / Follow-ups
- Notion Property-Namen (z. B. `Name`) sollten ggf. konfigurierbar gemacht werden.
- Duplikaterkennung aktuell heuristisch; optionaler zweiter LLM-Check kann ergänzt werden.
- Für Produktionsbetrieb: Auth für Web-UI ergänzen (WireGuard-only reicht oft, aber Defense-in-depth empfohlen).
