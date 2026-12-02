// Conversão de data/hora entre o front ("2026-11-25" + "14:30") e a API ("2026-11-25T14:30:00").
// ATENÇÃO: assume que a API usa horário local sem fuso (LocalDateTime). Se ela usar OffsetDateTime/Instant, ajuste só aqui.
export const hhmm = (s) => (s ? String(s).slice(0, 5) : '')
export const paraApi = (data, hora) => `${data}T${hora}:00`
export const deApi = (iso) => ({ data: String(iso).slice(0, 10), hora: String(iso).slice(11, 16) })
export const minutosEntre = (a, b) => Math.round((new Date(String(b).slice(0, 19)) - new Date(String(a).slice(0, 19))) / 60000)
