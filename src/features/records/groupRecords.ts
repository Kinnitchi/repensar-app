import type {RecordSummary} from "./types";

// Como a tela inicial organiza a lista: rascunhos numa seção própria no topo,
// e os registros concluídos agrupados pelo dia em que aconteceram (no fuso do aparelho).
// Funções puras (sem React, sem banco): dá para testar só passando dados e uma data "agora".

export type RecordSection = {
  key: string; // "drafts" ou o dia local, como "2026-12-06"
  title: string; // "Continuar de onde parou", "Hoje", "Ontem", "Quarta, 3 de dez.", "26 de nov."
  count: string; // "1 rascunho", "3 registros"
  data: RecordSummary[];
};

const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const DAY_MS = 24 * 60 * 60 * 1000;

const dayMonth = new Intl.DateTimeFormat("pt-BR", {day: "numeric", month: "short"});
const dayMonthYear = new Intl.DateTimeFormat("pt-BR", {day: "numeric", month: "short", year: "numeric"});
const time = new Intl.DateTimeFormat("pt-BR", {hour: "2-digit", minute: "2-digit"});

// A lista já vem do banco do mais novo para o mais antigo, e os grupos mantêm essa ordem.
export function groupRecords(records: RecordSummary[], now: Date = new Date()): RecordSection[] {
  const sections: RecordSection[] = [];

  const drafts = records.filter((record) => record.status === "draft");
  if (drafts.length > 0) {
    sections.push({key: "drafts", title: "Continuar de onde parou", count: plural(drafts.length, "rascunho", "rascunhos"), data: drafts});
  }

  const byDay = new Map<string, RecordSummary[]>();
  for (const record of records) {
    if (record.status !== "completed") {
      continue;
    }
    const key = localDayKey(new Date(record.occurredAt));
    const day = byDay.get(key);
    if (day) {
      day.push(record);
    } else {
      byDay.set(key, [record]);
    }
  }

  for (const [key, data] of byDay) {
    sections.push({key, title: formatDay(new Date(data[0].occurredAt), now), count: plural(data.length, "registro", "registros"), data});
  }
  return sections;
}

// "Hoje", "Ontem", "Quarta, 3 de dez." (até 6 dias atrás), "26 de nov." (este ano) ou "26 de nov. de 2025".
// Depois de uma semana, a data absoluta é mais clara do que "há 12 dias".
export function formatDay(date: Date, now: Date = new Date()): string {
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (daysAgo === 0) {
    return "Hoje";
  }
  if (daysAgo === 1) {
    return "Ontem";
  }
  if (daysAgo > 1 && daysAgo < 7) {
    return `${WEEKDAYS[date.getDay()]}, ${dayMonth.format(date)}`;
  }
  return date.getFullYear() === now.getFullYear() ? dayMonth.format(date) : dayMonthYear.format(date);
}

// Só a hora, "14:37": dentro de uma seção, o dia já está no título.
export function formatTime(date: Date): string {
  return time.format(date);
}

// Para o rascunho, que fica fora das seções de dia: "hoje, 14:40", "ontem, 17:00", "quinta, 4 de dez.".
export function formatDraftDate(date: Date, now: Date = new Date()): string {
  const day = formatDay(date, now);
  if (day === "Hoje" || day === "Ontem") {
    return `${day.toLowerCase()}, ${formatTime(date)}`;
  }
  return day.charAt(0).toLowerCase() + day.slice(1);
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

// Chave do dia no fuso do aparelho. toISOString() usaria UTC e jogaria um registro das 22h para o dia seguinte.
function localDayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
